import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateAttachments1747747700000 implements MigrationInterface {
  name = 'CreateAttachments1747747700000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE TABLE "attachments" (
                "id" SERIAL NOT NULL,
                "ticket_id" integer NOT NULL,
                "file_name" character varying NOT NULL,
                "mime_type" character varying NOT NULL,
                "storage_path" character varying NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "PK_attachments_id" PRIMARY KEY ("id"),
                CONSTRAINT "FK_attachments_ticket_id" FOREIGN KEY ("ticket_id") REFERENCES "tickets"("id") ON DELETE CASCADE
            )
        `);

    await queryRunner.query(
      `CREATE INDEX "IDX_attachments_ticket_id" ON "attachments" ("ticket_id")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "attachments"`);
  }
}
