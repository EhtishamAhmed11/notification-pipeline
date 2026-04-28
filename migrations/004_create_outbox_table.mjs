export async function up(knex) {
  await knex.schema.createTable("outbox", (table) => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.string("event_type").notNullable();
    table.string("topic").notNullable();
    table.jsonb("payload").notNullable();
    table.boolean("published").notNullable().defaultTo(false);
    table.timestamp("created_at").defaultTo(knex.fn.now());
  });
}

export async function down(knex) {
  await knex.schema.dropTable("outbox");
}
