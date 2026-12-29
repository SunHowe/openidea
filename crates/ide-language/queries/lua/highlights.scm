(parameters name: (identifier) @parameter)
(field name: (identifier) @property)
(dot_index_expression field: (identifier) @property)

; More specific captures override the ordinary field colour.
(function_declaration name: (identifier) @function.definition)
(function_declaration name: (method_index_expression method: (identifier) @function.definition))
(function_declaration name: (dot_index_expression field: (identifier) @function.definition))
(field name: (identifier) @function.definition value: (function_definition))
(assignment_statement
  (variable_list . name: (identifier) @function.definition .)
  (expression_list . value: (function_definition) .))
(assignment_statement
  (variable_list . name: (dot_index_expression field: (identifier) @function.definition) .)
  (expression_list . value: (function_definition) .))

(function_call name: (identifier) @function)
(function_call name: (method_index_expression method: (identifier) @function))
(function_call name: (dot_index_expression field: (identifier) @function))
