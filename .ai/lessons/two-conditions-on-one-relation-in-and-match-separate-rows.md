---
{"title": "Two conditions on one relation in $and match separate rows", "modules": ["cms"], "areas": ["backend"], "topics": ["orm"]}
---

# Two conditions on one relation in $and match separate rows

A store filter `$and: [{ tags: { id: { $in: [A] } } }, { tags: { id: { $in: [B] } } }]`, which
`?$and[0][tag_ids]=A&$and[1][tag_ids]=B` builds, could look like one JOIN of `tags` with
`id = A AND id = B`, which no row meets. It is not: each item of `$and` matches a row of the relation of
its own, so the query answers the documents that hold both tags. `tag_ids[]=A&tag_ids[]=B`, one
condition with `$in`, answers those that hold either.

Checked on Medusa 2.22.7 with MikroORM 6.6.17, in the first host: four posts held one of two tags, and
`$and` answered the one post that held both.

Use `$and` of one condition per value for "every value of the list" on a `manyToMany`, and a list in
one condition for "any value". The HTTP test "lists the recipes with every tag of $and" in
`store-cms-documents.spec.ts` holds it across a Medusa bump.
