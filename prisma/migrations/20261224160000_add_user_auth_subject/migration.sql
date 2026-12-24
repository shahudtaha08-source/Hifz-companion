-- Add the external identity subject without linking or reassigning any legacy account.
-- Nullable values preserve existing local/demo rows; uniqueness prevents one auth
-- identity from being attached to multiple internal users.
ALTER TABLE "User" ADD COLUMN "authUserId" TEXT;

CREATE UNIQUE INDEX "User_authUserId_key" ON "User"("authUserId");
