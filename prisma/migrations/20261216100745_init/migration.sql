-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('Masculino', 'Feminino');

-- CreateTable
CREATE TABLE "characters" (
    "id" SERIAL NOT NULL,
    "slug" TEXT NOT NULL,
    "wiki_title" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "gender" "Gender" NOT NULL,
    "affiliation" TEXT NOT NULL,
    "devil_fruit_name" TEXT,
    "devil_fruit_type" TEXT,
    "haki" TEXT[],
    "bounty" BIGINT NOT NULL,
    "height" INTEGER NOT NULL,
    "origin_arc" TEXT NOT NULL,
    "first_appearance" TEXT NOT NULL,
    "image_url" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "characters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "daily_challenges" (
    "challenge_date" DATE NOT NULL,
    "character_id" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "daily_challenges_pkey" PRIMARY KEY ("challenge_date")
);

-- CreateIndex
CREATE UNIQUE INDEX "characters_slug_key" ON "characters"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "characters_wiki_title_key" ON "characters"("wiki_title");

-- CreateIndex
CREATE INDEX "characters_name_idx" ON "characters"("name");

-- CreateIndex
CREATE INDEX "characters_is_active_idx" ON "characters"("is_active");

-- CreateIndex
CREATE INDEX "daily_challenges_character_id_idx" ON "daily_challenges"("character_id");

-- AddForeignKey
ALTER TABLE "daily_challenges" ADD CONSTRAINT "daily_challenges_character_id_fkey" FOREIGN KEY ("character_id") REFERENCES "characters"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
