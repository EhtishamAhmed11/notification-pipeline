export default {
  development: {
    client: "pg",
    connection: {
      host: "localhost",
      port: 5432,
      user: "admin",
      password: "password",
      database: "app_db",
    },
    migrations: {
      directory: "./migrations",
      loadExtensions: [".mjs"],
    },
  },
};
