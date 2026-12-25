CREATE TABLE "principal_allocations" (
	"transaction_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"rub_minor" bigint NOT NULL,
	CONSTRAINT "principal_allocations_transaction_id_student_id_pk" PRIMARY KEY("transaction_id","student_id"),
	CONSTRAINT "principal_allocations_positive" CHECK ("principal_allocations"."rub_minor" > 0)
);
--> statement-breakpoint
ALTER TABLE "principal_allocations" ADD CONSTRAINT "principal_allocations_transaction_id_principal_transactions_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."principal_transactions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "principal_allocations" ADD CONSTRAINT "principal_allocations_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "principal_allocations_student_idx" ON "principal_allocations" USING btree ("student_id");