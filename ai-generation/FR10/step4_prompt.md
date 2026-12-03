STEP 4 of 4 - CONSOLIDATE.
Merge the cases from steps 2 and 3 into one final list: remove duplicates, keep IDs FR10-AI-01.. continuous, make every expected result concrete and checkable (status code + body assertion), and make sure there are at least 35 cases. Output the final table only (plus a 3-line coverage summary at the end).
Output format for test cases (Markdown table, one row per case):
| ID | Title | Technique (EP/BVA/ST/SEC/SCHEMA) | Preconditions | Request (method, URL, headers, body) | Expected status | Expected response / assertions | Requirement ref |
