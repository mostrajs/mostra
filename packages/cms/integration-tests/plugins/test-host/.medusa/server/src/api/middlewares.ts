import { allowFields, defineMiddlewares } from "@medusajs/framework/http"

/**
 * The relation paths the store tests select with `fields`, which a host adds for its storefront. A hidden
 * field and a path two levels deep are among them, as a host may add them too.
 */
const RELATION_PATHS = [
  "tags.name",
  "tags",
  "recipes.title",
  "related_recipe.title",
  "related_recipe.notes",
  "related_recipe",
  "tags.recipes.title",
]

/**
 * The middleware a host adds on the CMS's store routes. Medusa sorts a wildcard matcher before the
 * routes' own `/store/cms/:collection`, so `req.allowed` holds the paths when `verifyStoreQuery` reads it.
 */
export default defineMiddlewares({
  routes: [
    {
      matcher: "/store/cms/*",
      methods: ["GET"],
      middlewares: [allowFields(RELATION_PATHS)],
    },
  ],
})
