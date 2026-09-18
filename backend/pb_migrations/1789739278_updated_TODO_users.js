/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_735108684")

  // update collection data
  unmarshal({
    "indexes": [
      "CREATE UNIQUE INDEX `idx_tokenKey_etf0c5ecw7` ON `TODO_users` (`tokenKey`)",
      "CREATE UNIQUE INDEX `idx_email_etf0c5ecw7` ON `TODO_users` (`email`) WHERE `email` != ''",
      "CREATE UNIQUE INDEX `idx_0b8k6w8bjq` ON `TODO_users` (`username`)"
    ],
    "passwordAuth": {
      "identityFields": [
        "username"
      ]
    }
  }, collection)

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_735108684")

  // update collection data
  unmarshal({
    "indexes": [
      "CREATE UNIQUE INDEX `idx_tokenKey_etf0c5ecw7` ON `TODO_users` (`tokenKey`)",
      "CREATE UNIQUE INDEX `idx_email_etf0c5ecw7` ON `TODO_users` (`email`) WHERE `email` != ''"
    ],
    "passwordAuth": {
      "identityFields": [
        "email"
      ]
    }
  }, collection)

  return app.save(collection)
})
