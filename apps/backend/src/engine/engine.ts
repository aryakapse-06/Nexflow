import { ExecutionStatus, records } from "@repo/db";
import TelegramBot from "node-telegram-bot-api";
import { executionEvents } from "../events/executionEvents.js";


async function getCredential(data: any, userId: string){
    const credentialId = data.config?.credential;
    if (typeof credentialId !== "string" || !credentialId){
        throw new Error("Credential not found")
    }
    const credential = await records.credential.findFirst({
        where: {
            id: credentialId, userId, platform: "telegram"
        },
        select: {
            data: true
        }
    })
    if (!credential) throw new Error("Credential not found in DB");

    return credential.data;
}


export async function runEngine(workflowId: string, nodes: any, executionId: string, triggerNodeId?:string) {
    const actionNodes = nodes.filter((node: any)=> node.type !== "trigger");
    if (actionNodes.some((node: any) => node.data?.type !== "telegram")) {
        throw new Error("Workflow contains an unsupported action. Remove it before running.");
    }
    if (actionNodes.length === 0) return;

    const workflow = await records.workflow.findFirst({ where: { id: workflowId } });
    if (!workflow) throw new Error("Workflow not found");
    let previousNodeId: string | undefined;

    let triggerSuccessEmitted = false;

    for(const node of actionNodes) {
        const { id: nodeId, data } = node;
        const credentialData = await getCredential(data, workflow.userId);
        // Emit start event for node
        executionEvents.emit("update", { executionId, nodeId, status: "RUNNING", ts: Date.now() });

        // Mark trigger as SUCCESS when the first action starts running
        if (!triggerSuccessEmitted && triggerNodeId) {
            executionEvents.emit("update", { executionId, nodeId: triggerNodeId, status: "SUCCESS", ts: Date.now() });
            triggerSuccessEmitted = true;
        }

        const result = await telegramAction(data, credentialData, executionId, nodeId, previousNodeId);
        if (!result.success) throw new Error("Telegram execution failed");
        previousNodeId = nodeId;
        // Emit success for node
        executionEvents.emit("update", { executionId, nodeId, status: "SUCCESS", ts: Date.now() });
    }
}

async function telegramAction(data: any, credentialData: any, executionId: string, nodeId: string, previousNodeId?: string) {
    const nodeExecution = await records.nodeExecution.create({
        data: {
            executionId: executionId,
            nodeId: nodeId,
            status: ExecutionStatus.RUNNING
        }
    })
    if(!nodeExecution) {
        executionEvents.emit("update", { executionId, nodeId, status: "FAILED", ts: Date.now(), error: "Failed to create node execution" });
        return {error: "Failed to create node execution", success: false }
    }

    //get data for actual function
    const { chatId } = data.config;
    let message = data.config.message;
    const { apikey } = credentialData;

    if(!message) {
        const response = await records.nodeExecution.findFirst({
            where: {
                nodeId: previousNodeId ?? null,
                executionId,
            },
            select: {
                output: true
            }
        });
        if(!response?.output) {
            await records.nodeExecution.update({
                where: {
                    id: nodeExecution.id
                },
                data: {
                    status: ExecutionStatus.FAILED,
                    endedAt: new Date(),
                    error: "Message is required"
                }
            })
            executionEvents.emit("update", { executionId, nodeId, status: "FAILED", ts: Date.now(), error: "Message is required" });
            return { success: false, error: "Message is required"}
        }
        message = response.output as string;
    }
    const bot = new TelegramBot(apikey);
    let telegramData: any;
    try{
        telegramData = await bot.sendMessage(chatId, message);
    }catch(err) {
        await records.nodeExecution.update({
            where: {
                id: nodeExecution.id
            },
            data: {
                status: ExecutionStatus.FAILED,
                endedAt: new Date(),
                error: "Failed to send message"
            }
        })
        executionEvents.emit("update", { executionId, nodeId, status: "FAILED", ts: Date.now(), error: "Failed to send message" });
        return {error: "Failed to send message", success: false}
    }

    const updatedExecution = await records.nodeExecution.update({
        where: {
            id: nodeExecution.id
        },
        data: {
            status: ExecutionStatus.SUCCESS,
            endedAt: new Date(),
            output: telegramData as any
        }
    })
    if(!updatedExecution) {
        return { error: "Failed to execute node", success: false}
    }
    return { data: telegramData, success: true}
}
