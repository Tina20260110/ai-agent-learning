-- 1. Create users table
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- 2. Email must be unique
CREATE UNIQUE INDEX "users_email_key"
ON "users"("email");

-- 3. Add nullable user_id to preserve existing sessions
ALTER TABLE "sessions"
ADD COLUMN "user_id" UUID;

-- 4. Add foreign key
ALTER TABLE "sessions"
ADD CONSTRAINT "sessions_user_id_fkey"
FOREIGN KEY ("user_id")
REFERENCES "users"("id")
ON DELETE RESTRICT
ON UPDATE CASCADE;