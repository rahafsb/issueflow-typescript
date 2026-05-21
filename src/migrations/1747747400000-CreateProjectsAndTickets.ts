import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateProjectsAndTickets1747747400000 implements MigrationInterface {
  name = 'CreateProjectsAndTickets1747747400000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE TABLE "projects" (
                "id" SERIAL NOT NULL,
                "name" character varying NOT NULL,
                "description" text NOT NULL,
                "owner_id" integer NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "PK_projects_id" PRIMARY KEY ("id"),
                CONSTRAINT "FK_projects_owner_id" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE RESTRICT
            )
        `);

    await queryRunner.query(
      `CREATE TYPE "public"."tickets_status_enum" AS ENUM('TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."tickets_priority_enum" AS ENUM('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."tickets_type_enum" AS ENUM('BUG', 'FEATURE', 'TECHNICAL')`,
    );

    await queryRunner.query(`
            CREATE TABLE "tickets" (
                "id" SERIAL NOT NULL,
                "title" character varying NOT NULL,
                "description" text NOT NULL,
                "status" "public"."tickets_status_enum" NOT NULL DEFAULT 'TODO',
                "priority" "public"."tickets_priority_enum" NOT NULL,
                "type" "public"."tickets_type_enum" NOT NULL,
                "project_id" integer NOT NULL,
                "assignee_id" integer,
                "due_date" TIMESTAMP WITH TIME ZONE,
                "version" integer NOT NULL DEFAULT 1,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "PK_tickets_id" PRIMARY KEY ("id"),
                CONSTRAINT "FK_tickets_project_id" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE,
                CONSTRAINT "FK_tickets_assignee_id" FOREIGN KEY ("assignee_id") REFERENCES "users"("id") ON DELETE SET NULL
            )
        `);

    await queryRunner.query(
      `CREATE INDEX "IDX_tickets_project_id" ON "tickets" ("project_id")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "tickets"`);
    await queryRunner.query(`DROP TYPE "public"."tickets_type_enum"`);
    await queryRunner.query(`DROP TYPE "public"."tickets_priority_enum"`);
    await queryRunner.query(`DROP TYPE "public"."tickets_status_enum"`);
    await queryRunner.query(`DROP TABLE "projects"`);
  }
}
