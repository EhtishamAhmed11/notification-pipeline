export async function up(knex) {
  await knex.schema.createTable("audit_logs", (table) => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.uuid("event_id").notNullable().unique();
    table.string("event_type").notNullable();
    table.string("topic").notNullable();
    table.string("source").notNullable();
    table.jsonb("payload").notNullable();
    table.timestamp("created_at").defaultTo(knex.fn.now());
  });
}

export async function down(knex) {
  await knex.schema.dropTable("audit_logs");
}
