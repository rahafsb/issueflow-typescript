import { MigrationInterface, QueryRunner } from 'typeorm';

export class AdvancedTicketFeatures1747747600000 implements MigrationInterface {
  name = 'AdvancedTicketFeatures1747747600000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "projects" ADD "deleted_at" TIMESTAMP WITH TIME ZONE`,
    );
    await queryRunner.query(
      `ALTER TABLE "tickets" ADD "deleted_at" TIMESTAMP WITH TIME ZONE`,
    );
    await queryRunner.query(
      `ALTER TABLE "tickets" ADD "is_overdue" boolean NOT NULL DEFAULT false`,
    );

    await queryRunner.query(`
            CREATE TABLE "ticket_dependencies" (
                "id" SERIAL NOT NULL,
                "ticket_id" integer NOT NULL,
                "blocker_ticket_id" integer NOT NULL,
                CONSTRAINT "PK_ticket_dependencies_id" PRIMARY KEY ("id"),
                CONSTRAINT "UQ_ticket_dependencies_ticket_blocker" UNIQUE ("ticket_id", "blocker_ticket_id"),
                CONSTRAINT "CHK_ticket_dependencies_not_self" CHECK ("ticket_id" <> "blocker_ticket_id"),
                CONSTRAINT "FK_ticket_dependencies_ticket_id" FOREIGN KEY ("ticket_id") REFERENCES "tickets"("id") ON DELETE CASCADE,
                CONSTRAINT "FK_ticket_dependencies_blocker_ticket_id" FOREIGN KEY ("blocker_ticket_id") REFERENCES "tickets"("id") ON DELETE CASCADE
            )
        `);

    await queryRunner.query(
      `CREATE INDEX "IDX_ticket_dependencies_ticket_id" ON "ticket_dependencies" ("ticket_id")`,
    );

    await queryRunner.query(
      `ALTER TYPE "public"."audit_logs_action_enum" ADD VALUE IF NOT EXISTS 'AUTO_ASSIGN'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "ticket_dependencies"`);
    await queryRunner.query(`ALTER TABLE "tickets" DROP COLUMN "is_overdue"`);
    await queryRunner.query(`ALTER TABLE "tickets" DROP COLUMN "deleted_at"`);
    await queryRunner.query(`ALTER TABLE "projects" DROP COLUMN "deleted_at"`);
  }
}
