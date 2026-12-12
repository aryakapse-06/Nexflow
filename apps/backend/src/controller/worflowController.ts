import { deleteWorkflowRecords, records } from "@repo/db";
import { Request, Response } from "express";

export async function createWorkflow(req: Request, res: Response) {
    try {
        const { title, isEnabled, flow, nodes, edges } = req.body;
        const userId = req.user?.id;

        if (!title || !flow) {
            return res.status(400).json({
                success: false,
                message: "Inputs incomplete/ invalid"
            })
        }

        if (typeof isEnabled !== "boolean") {
            return res.status(400).json({ success: false, message: "isEnabled must be boolean" });
        }

        //to make userId valid below
        if (!userId) throw new Error("User ID is required");

        const workflow = await records.workflow.create({
            data: {
                title,
                userId,
                isEnabled,
                nodes,
                edges,
                flow
            }
        })
        if (!workflow) {
            return res.status(403).json({
                success: false,
                message: "Error creating workflow"
            })
        }
        res.status(200).json({
            success: true,
            message: "Successfully created workflow",
            workflow
        })
    } catch (err) {
        console.log(err);
        res.status(500).json({
            message: "Unable to create workflow, retry later"
        })
    }
}

export async function getWorkflow(req: Request, res: Response) {
    try {
        const workflowId = req.params.id;
        const userId = req.user?.id;

        if (!workflowId) {
            return res.status(401).json({
                success: false,
                message: "Please provide workflowId"
            })
        }

        const workflow = await records.workflow.findFirst({
            where: {
                id: workflowId,
                userId,
            },
            select: {
                id: true,
                title: true,
                isEnabled: true,
                nodes: true,
                edges: true,
                flow: true
            }
        })

        if (!workflow) {
            return res.status(402).json({
                succes: false,
                message: "Workflow not found"
            })
        }

        res.status(200).json({
            success: true,
            workflow
        })
    } catch (err) {
        console.log(err);
        res.status(500).json({
            message: "error fetching workflow"
        })
    }
}

export async function getAllWorkflows(req: Request, res: Response) {
    try {
        const userId = req.user?.id;

        const allWorkflows = await records.workflow.findMany({
            where: {
                userId
            },
            select: {
                id: true,
                title: true,
                isEnabled: true,
                nodes: true,
                edges: true,
                flow: true,
                createdAt: true,
                updatedAt: true
            },
            orderBy: {
                updatedAt: "desc"
            }
        })

        if (!allWorkflows) {
            return res.status(402).json({
                success: false,
                message: "Workflows not found"
            })
        }

        res.status(200).json({
            success: true,
            message: "All worflows :",
            workflows: allWorkflows
        })
    } catch (err) {
        console.log(err);
        res.status(500).json({
            message: "Error fetching workflows"
        })
    }
}

export async function updateWorkflow(req: Request, res: Response) {
    try {
        const workflowId = req.params.id;
        const { title, isEnabled, flow, nodes, edges } = req.body;
        const userId = req.user?.id;

        const existing = await records.workflow.findFirst({
            where: { id: workflowId, userId }
        });

        if (!existing) {
            return res.status(402).json({
                success: false,
                message: "Workflow doesn't exist"
            });
        }

        const updated = await records.workflow.update({
            where: { id: workflowId, userId },
            data: {
                title,
                isEnabled,
                nodes,
                edges,
                flow,
                updatedAt: new Date()
            }
        });

        res.status(200).json({
            success: true,
            message: "workflow updated successfully",
            workflow: updated
        });

    } catch (err) {
        console.log(err);
        res.status(500).json({
            message: "Error updating workflow"
        });
    }
}


export async function deleteWorkflow(req: Request, res: Response) {
  try {
    const workflowId = req.params.id;
    const userId = req.user!.id;

    // Verify workflow belongs to user
    const deleted = await deleteWorkflowRecords(String(workflowId), userId);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Workflow not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Workflow deleted successfully",
      workflowId
    });

  } catch (err) {
    console.error(err);
    return res.status(500).json({
      message: "Error deleting workflow"
    });
  }
}
