export async function up(knex) {
  await knex.schema.createTable("order_items", (table) => {
    table.uuid("item_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table
      .uuid("order_id")
      .notNullable()
      .references("order_id")
      .inTable("orders");
    table.string("item_name").notNullable();
    table.text("description");
    table.integer("quantity").notNullable();
    table.decimal("unit_price", 10, 2).notNullable();
    table.string("currency").notNullable().defaultTo("PKR");
  });
}
export async function down(knex) {
  await knex.schema.dropTable("order_items");
}
