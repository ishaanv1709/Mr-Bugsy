# Time and shipping operations migration

Repair the customer calculations in a.json and b.json. Each file is an ordered JSON array of 100 independent configurations. Each row has a string id, a formula and 24 examples with numeric input fields and an expected number. The examples describe the intended behavior. Some formulas already work. Others contain one or several independent transcription errors.

Submit both files together in one folder. Change only formula strings. Keep every row, field, ID, example and array order intact. Infer the calculation for new inputs as well. Do not encode sample lookups or special cases tied to the examples.

Each formula may contain up to 240 characters. Use the row's input names, nonnegative decimal literals (digits with an optional fractional part), parentheses, unary + or -, binary + - * / %, comparisons < <= > >= === !==, conditional expressions (condition ? yes : no), and Math.min, Math.max, Math.ceil, Math.floor, Math.round, Math.abs. Min and max take one or more arguments. Other functions take one. Use spaces to separate successive signs. No comments, assignments, exponent notation or other JS constructs. Follow JavaScript number semantics and precedence. Each result must be a finite number strictly equal to the expected value without tolerance. Flags use 0 or 1. Input quantities are nonnegative integers.
