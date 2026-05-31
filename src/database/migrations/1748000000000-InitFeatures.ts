import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Covers all schema additions from the feature.MD implementation:
 *  - niches + sub_niches tables
 *  - posts: sub_niche_id (FK), video_url
 *  - notifications: conversation_id, MESSAGE enum value
 *  - xpstv_videos table
 */
export class InitFeatures1748000000000 implements MigrationInterface {
  name = 'InitFeatures1748000000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    // ── niches ────────────────────────────────────────────────────────────────
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "niches" (
        "id"         UUID        NOT NULL DEFAULT uuid_generate_v4(),
        "name"       VARCHAR     NOT NULL,
        "emoji"      VARCHAR,
        "createdAt"  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        CONSTRAINT "PK_niches" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_niches_name" UNIQUE ("name")
      )
    `);

    // ── sub_niches ────────────────────────────────────────────────────────────
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "sub_niches" (
        "id"        UUID        NOT NULL DEFAULT uuid_generate_v4(),
        "name"      VARCHAR     NOT NULL,
        "niche_id"  UUID        NOT NULL,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        CONSTRAINT "PK_sub_niches" PRIMARY KEY ("id"),
        CONSTRAINT "FK_sub_niches_niche" FOREIGN KEY ("niche_id")
          REFERENCES "niches"("id") ON DELETE CASCADE
      )
    `);

    // ── posts: sub_niche_id ───────────────────────────────────────────────────
    await queryRunner.query(`
      ALTER TABLE "posts"
        ADD COLUMN IF NOT EXISTS "sub_niche_id" UUID,
        ADD COLUMN IF NOT EXISTS "videoUrl"     VARCHAR
    `);

    await queryRunner.query(`
      ALTER TABLE "posts"
        ADD CONSTRAINT IF NOT EXISTS "FK_posts_sub_niche"
          FOREIGN KEY ("sub_niche_id") REFERENCES "sub_niches"("id") ON DELETE SET NULL
    `);

    // ── notifications: conversation_id + MESSAGE type ─────────────────────────
    await queryRunner.query(`
      ALTER TYPE "notifications_type_enum" ADD VALUE IF NOT EXISTS 'message'
    `);

    await queryRunner.query(`
      ALTER TABLE "notifications"
        ADD COLUMN IF NOT EXISTS "conversationId" UUID
    `);

    // ── xpstv_videos ─────────────────────────────────────────────────────────
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "xpstv_videos" (
        "id"            UUID        NOT NULL DEFAULT uuid_generate_v4(),
        "title"         VARCHAR,
        "videoUrl"      VARCHAR     NOT NULL,
        "thumbnailUrl"  VARCHAR,
        "author_id"     UUID        NOT NULL,
        "likesCount"    INT         NOT NULL DEFAULT 0,
        "createdAt"     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        CONSTRAINT "PK_xpstv_videos" PRIMARY KEY ("id"),
        CONSTRAINT "FK_xpstv_videos_author" FOREIGN KEY ("author_id")
          REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "xpstv_videos"`);

    await queryRunner.query(`
      ALTER TABLE "notifications" DROP COLUMN IF EXISTS "conversationId"
    `);

    await queryRunner.query(`
      ALTER TABLE "posts"
        DROP CONSTRAINT IF EXISTS "FK_posts_sub_niche",
        DROP COLUMN IF EXISTS "sub_niche_id",
        DROP COLUMN IF EXISTS "videoUrl"
    `);

    await queryRunner.query(`DROP TABLE IF EXISTS "sub_niches"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "niches"`);
  }
}
