export async function up(knex) {
  await knex.schema.createTable("orders", (table) => {
    table.uuid("order_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.uuid("user_id").notNullable().references("user_id").inTable("users");
    table.string("status").notNullable().defaultTo("created");
    table.decimal("total_amount", 10, 2).notNullable();
    table.string("currency").notNullable().defaultTo("PKR");
    table.timestamp("created_at").defaultTo(knex.fn.now());
    table.timestamp("updated_at").defaultTo(knex.fn.now());
  });
}

export async function down(knex) {
  await knex.schema.dropTable("orders");
}
