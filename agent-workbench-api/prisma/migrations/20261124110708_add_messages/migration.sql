-- CreateTable
CREATE TABLE "messages" (
    "id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "role" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ (3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "messages_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "messages" 
ADD CONSTRAINT "messages_session_id_fkey" 
FOREIGN KEY ("session_id") 
REFERENCES "sessions" ("id") 
ON DELETE CASCADE 
ON UPDATE CASCADE;

-- Ensure Message role belongs to the allowed set
ALTER TABLE "messages" 
ADD CONSTRAINT "valid_message_role" CHECK ("role" IN ('user', 'assistant'));
