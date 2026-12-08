-- CreateTable
CREATE TABLE "userRequest" (
    "id" UUID NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "email" VARCHAR(320) NOT NULL,
    "subject" VARCHAR(200) NOT NULL,
    "message" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "userRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "userRequest_created_at_idx" ON "userRequest"("created_at");
