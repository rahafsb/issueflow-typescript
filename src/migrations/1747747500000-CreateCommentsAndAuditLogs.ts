import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateCommentsAndAuditLogs1747747500000 implements MigrationInterface {
  name = 'CreateCommentsAndAuditLogs1747747500000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE TABLE "comments" (
                "id" SERIAL NOT NULL,
                "content" text NOT NULL,
                "ticket_id" integer NOT NULL,
                "author_id" integer NOT NULL,
                "version" integer NOT NULL DEFAULT 1,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "PK_comments_id" PRIMARY KEY ("id"),
                CONSTRAINT "FK_comments_ticket_id" FOREIGN KEY ("ticket_id") REFERENCES "tickets"("id") ON DELETE CASCADE,
                CONSTRAINT "FK_comments_author_id" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE RESTRICT
            )
        `);

    await queryRunner.query(`
            CREATE TABLE "comment_mentions" (
                "id" SERIAL NOT NULL,
                "comment_id" integer NOT NULL,
                "user_id" integer NOT NULL,
                CONSTRAINT "PK_comment_mentions_id" PRIMARY KEY ("id"),
                CONSTRAINT "UQ_comment_mentions_comment_user" UNIQUE ("comment_id", "user_id"),
                CONSTRAINT "FK_comment_mentions_comment_id" FOREIGN KEY ("comment_id") REFERENCES "comments"("id") ON DELETE CASCADE,
                CONSTRAINT "FK_comment_mentions_user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
            )
        `);

    await queryRunner.query(
      `CREATE INDEX "IDX_comment_mentions_user_id" ON "comment_mentions" ("user_id")`,
    );

    await queryRunner.query(
      `CREATE TYPE "public"."audit_logs_action_enum" AS ENUM('CREATE', 'UPDATE', 'DELETE')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."audit_logs_entity_type_enum" AS ENUM('USER', 'PROJECT', 'TICKET', 'COMMENT')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."audit_logs_actor_enum" AS ENUM('USER', 'SYSTEM')`,
    );

    await queryRunner.query(`
            CREATE TABLE "audit_logs" (
                "id" SERIAL NOT NULL,
                "action" "public"."audit_logs_action_enum" NOT NULL,
                "entity_type" "public"."audit_logs_entity_type_enum" NOT NULL,
                "entity_id" integer NOT NULL,
                "performed_by" integer,
                "actor" "public"."audit_logs_actor_enum" NOT NULL,
                "timestamp" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "PK_audit_logs_id" PRIMARY KEY ("id"),
                CONSTRAINT "FK_audit_logs_performed_by" FOREIGN KEY ("performed_by") REFERENCES "users"("id") ON DELETE SET NULL
            )
        `);

    await queryRunner.query(
      `CREATE INDEX "IDX_audit_logs_entity" ON "audit_logs" ("entity_type", "entity_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_audit_logs_performed_by" ON "audit_logs" ("performed_by")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "audit_logs"`);
    await queryRunner.query(`DROP TYPE "public"."audit_logs_actor_enum"`);
    await queryRunner.query(`DROP TYPE "public"."audit_logs_entity_type_enum"`);
    await queryRunner.query(`DROP TYPE "public"."audit_logs_action_enum"`);
    await queryRunner.query(`DROP TABLE "comment_mentions"`);
    await queryRunner.query(`DROP TABLE "comments"`);
  }
}
