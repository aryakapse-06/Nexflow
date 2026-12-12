import { ExecutionStatus, records } from "@repo/db";
import { Request, Response } from "express";
import { runEngine } from "../engine/engine.js";
import { executionEvents } from "../events/executionEvents.js";

export type Flow = {
    nodes: any;
    edges: any;
};

export async function execute(req: Request, res: Response) {
    try {
        const { workflowId } = req.body;
        const userId = req.user!.id;
        if (typeof workflowId !== "string" || !workflowId) {
            return res.status(400).json({ success: false, message: "A workflow ID is required" });
        }

        const workflow = await records.workflow.findFirst({
            where: {
                id: workflowId,
                userId
            },
            select: {
                flow: true,
                isEnabled: true
            }
        });

        if (!workflow) {
            return res.status(404).json({
                success: false,
                message: "Workflow not found"
            });
        }

        if (!workflow.isEnabled) {
            return res.status(403).json({
                success: false,
                message: "Workflow not enabled"
            });
        }

        const flow = workflow.flow as Flow;
        const { nodes } = flow;
        if (nodes.some((node: any) => node.type !== "trigger" && node.data?.type !== "telegram")) {
            return res.status(400).json({
                success: false,
                message: "This workflow contains a removed action. Remove it before running.",
            });
        }

        const execution = await records.execution.create({
            data: {
                workflowId
            }
        });

        // Start workflow in background
        runExecution(workflowId, nodes, execution.id);

        return res.status(200).json({
            success: true,
            message: "Workflow execution started",
            executionId: execution.id
        });

    } catch (err) {
        console.log(err);
        return res.status(500).json({
            message: "Error while executing workflow"
        });
    }
}


// ---------------------------------------------------------
// BACKGROUND EXECUTION WITH EVENT EMITTERS (same as Version A)
// ---------------------------------------------------------
async function runExecution(workflowId: string, nodes: any[], executionId: string) {
    const triggerNode = nodes.find((n: any) => n.type === "trigger");
    const hasActionNodes = nodes.some((n: any) => n.type !== "trigger");

    try {
        // 1. Trigger START event
        if (triggerNode) {
            executionEvents.emit("update", {
                executionId,
                nodeId: triggerNode.id,
                status: "RUNNING",
                ts: Date.now()
            });
        }

        // 2. Run engine
        await runEngine(workflowId, nodes, executionId, triggerNode?.id);

        // 3. If there are NO action nodes, emit trigger SUCCESS manually after delay
        if (!hasActionNodes && triggerNode) {
            await new Promise(resolve => setTimeout(resolve, 500));
            executionEvents.emit("update", {
                executionId,
                nodeId: triggerNode.id,
                status: "SUCCESS",
                ts: Date.now()
            });
        }

        // 4. Mark execution SUCCESS
        await records.execution.update({
            where: { id: executionId },
            data: { status: ExecutionStatus.SUCCESS, endedAt: new Date() }
        });

    } catch (err) {
        // 5. On ERROR → emit FAILED event
        if (triggerNode) {
            executionEvents.emit("update", {
                executionId,
                nodeId: triggerNode.id,
                status: "FAILED",
                ts: Date.now()
            });
        }

        await records.execution.update({
            where: { id: executionId },
            data: { status: ExecutionStatus.FAILED, endedAt: new Date() }
        });
    }
}


export async function getExecution(req: Request, res: Response) {
    const userId = req.user?.id;

    try {
        const workflows = await records.workflow.findMany({
            where: { userId },
            select: { id: true, title: true },
        });
        const titles = new Map(workflows.map(workflow => [workflow.id, workflow.title]));
        const runs = await records.execution.findMany({
            where: { workflowId: { $in: [...titles.keys()] } },
            select: { id: true, status: true, startedAt: true, endedAt: true, workflowId: true },
            orderBy: { endedAt: "desc" },
        });
        const executions = runs.map(({ workflowId, ...run }) => ({
            ...run,
            workflow: { id: workflowId, title: titles.get(workflowId) },
        }));

        // findMany never returns null
        if (executions.length === 0) {
            return res.status(200).json({
                success: true,
                message: "No executions found",
                executions: []
            });
        }

        return res.status(200).json({
            success: true,
            message: "Execution fetched successfully",
            executions
        });

    } catch (err) {
        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Error while fetching executions"
        });
    }
}
