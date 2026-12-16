-- CreateTable
CREATE TABLE "sessions" (
    "id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "agent_runs" (
    "id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "question" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "started_at" TIMESTAMPTZ(3),
    "ended_at" TIMESTAMPTZ(3),

    CONSTRAINT "agent_runs_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "agent_runs" 
ADD CONSTRAINT "agent_runs_session_id_fkey" 
FOREIGN KEY ("session_id") 
REFERENCES "sessions"("id") 
ON DELETE CASCADE 
ON UPDATE CASCADE;

-- Ensure AgentRun status belongs to the allowed set
ALTER TABLE "agent_runs"
ADD CONSTRAINT "valid_agent_run_status"
CHECK (
    "status" IN (
        'pending',
        'running',
        'paused',
        'completed',
        'failed',
        'cancelled',
        'interrupted'
    )
);

-- Ensure the end time is not earlier than the start time
ALTER TABLE "agent_runs"
ADD CONSTRAINT "valid_run_time"
CHECK (
    "ended_at" >= "started_at"
);
