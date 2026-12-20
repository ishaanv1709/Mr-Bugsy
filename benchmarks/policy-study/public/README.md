# Restore the policy catalogs

A migration changed predicate values in three independent SaaS catalogs. Restore the behavior of the trusted service across every valid input. Some rules already work correctly.

Edit only the three JSON files in rules/. Keep the original array length, rule order, IDs, labels and each rule's exact set of predicate keys. No additional fields are permitted. Only values inside when may change.

schema.json lists the required input fields for each domain (shipping, benefits, rebates). A valid input assigns every field exactly once. Arrays enumerate allowed values. Objects with min and max describe inclusive integer domains. Every combination is valid.

Each when clause is a conjunction. For an enumerated field, provide a nonempty array of distinct allowed values. For an integer field, provide [low, high] with both bounds in the domain and low <= high. Bounds are inclusive. Fields absent from when are unrestricted. evaluate.mjs exports evaluate(rules, input), returning all distinct matching labels in catalog order, or [] if nothing matches.

Query oracle(domain, input) with a complete valid input to observe the trusted label array. For example, this is a valid shipping input.

    {"zone":"metro","service":"standard","parcel":"box","account":"member","signature":false,"weekend":true,"weight_g":400,"value_cents":7100,"distance_km":12}

Each hidden case earns one point only when the entire returned array equals the trusted array. Cases include qualifying combinations, nearby exclusions, overlapping rules, range boundaries and inputs with no matches. Invalid catalogs are rejected.
