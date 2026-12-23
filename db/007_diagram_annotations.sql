CREATE TABLE diagram_annotations (
  material_id uuid NOT NULL REFERENCES course_materials(id) ON DELETE CASCADE,
  account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  marks jsonb NOT NULL CHECK (jsonb_typeof(marks)='array'),
  PRIMARY KEY (material_id,account_id)
);
