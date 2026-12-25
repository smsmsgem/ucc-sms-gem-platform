-- Run as a single transaction on the target database. These examples are
-- visible to GEM 250, GEM 300 and the platform administrators' workspace.
INSERT INTO class_courses (cohort_id, module, name)
SELECT c.id, v.module, v.discipline
FROM cohorts c
CROSS JOIN (VALUES
  ('Demo: Human Anatomy', 'Upper Limb'),
  ('Demo: Human Anatomy', 'Thorax'),
  ('Demo: Human Physiology', 'Cardiovascular Physiology'),
  ('Demo: Human Physiology', 'Respiratory Physiology')
) v(module, discipline)
WHERE c.id IN ('gem-250', 'gem-300', 'system')
AND EXISTS (SELECT 1 FROM accounts WHERE role='super_admin' AND NOT suspended)
ON CONFLICT (cohort_id, module, name) DO NOTHING;

WITH examples(module, discipline, topic, stem, options, answer, explanation) AS (VALUES
  ('Demo: Human Anatomy', 'Upper Limb', 'Bones', 'Which bone lies on the thumb side of the forearm in anatomical position?', '["Ulna","Radius","Humerus","Scapula"]'::jsonb, 1, 'The radius is lateral, on the thumb side, in anatomical position.'),
  ('Demo: Human Anatomy', 'Upper Limb', 'Nerves', 'Which nerve passes through the carpal tunnel?', '["Ulnar nerve","Radial nerve","Median nerve","Axillary nerve"]'::jsonb, 2, 'The median nerve passes through the carpal tunnel with the flexor tendons.'),
  ('Demo: Human Anatomy', 'Thorax', 'Diaphragm', 'Which nerve provides the main motor supply to the diaphragm?', '["Vagus nerve","Phrenic nerve","Long thoracic nerve","Accessory nerve"]'::jsonb, 1, 'The phrenic nerve supplies the diaphragm and arises mainly from C3–C5.'),
  ('Demo: Human Anatomy', 'Thorax', 'Heart', 'Which heart chamber pumps blood into the pulmonary trunk?', '["Right atrium","Left atrium","Left ventricle","Right ventricle"]'::jsonb, 3, 'The right ventricle ejects blood through the pulmonary valve into the pulmonary trunk.'),
  ('Demo: Human Physiology', 'Cardiovascular Physiology', 'Cardiac output', 'How is cardiac output calculated?', '["Heart rate × stroke volume","Stroke volume ÷ heart rate","Heart rate × blood pressure","Stroke volume × blood pressure"]'::jsonb, 0, 'Cardiac output is volume per beat multiplied by beats per minute.'),
  ('Demo: Human Physiology', 'Cardiovascular Physiology', 'Conduction', 'Which structure normally initiates the heartbeat?', '["AV node","Bundle of His","Sinoatrial node","Purkinje fibres"]'::jsonb, 2, 'The sinoatrial node has the fastest spontaneous firing rate under normal conditions.'),
  ('Demo: Human Physiology', 'Respiratory Physiology', 'Ventilation', 'What happens to alveolar pressure relative to atmospheric pressure during quiet inspiration?', '["It rises above atmospheric pressure","It falls below atmospheric pressure","It stays equal throughout","It becomes equal to pleural pressure"]'::jsonb, 1, 'Thoracic expansion lowers alveolar pressure slightly below atmospheric pressure, drawing air in.'),
  ('Demo: Human Physiology', 'Respiratory Physiology', 'Gas transport', 'In what form is most oxygen carried in normal arterial blood?', '["Dissolved in plasma","As bicarbonate","Bound to albumin","Bound to haemoglobin"]'::jsonb, 3, 'Most oxygen is reversibly bound to haemoglobin, with a small amount dissolved in plasma.')
), creator AS (
  SELECT id FROM accounts WHERE role='super_admin' AND NOT suspended ORDER BY id LIMIT 1
), items AS (
  SELECT c.id AS course_id,c.cohort_id,e.*,md5(c.id::text || e.stem)::uuid AS question_id
  FROM examples e JOIN class_courses c ON c.module=e.module AND c.name=e.discipline
  WHERE c.cohort_id IN ('gem-250', 'gem-300', 'system')
), inserted AS (
  INSERT INTO mcq_questions(id,cohort_id,course_id,topic,source,status,practice_enabled,created_by)
  SELECT i.question_id,i.cohort_id,i.course_id,i.topic,'Exam Prep demo v1','published',true,a.id
  FROM items i CROSS JOIN creator a
  ON CONFLICT (id) DO NOTHING
  RETURNING id
)
INSERT INTO mcq_revisions(id,question_id,stem,options,answer,explanation)
SELECT md5(i.question_id::text || ':demo-revision')::uuid, i.question_id,i.stem,i.options,i.answer,i.explanation
FROM items i JOIN inserted q ON q.id=i.question_id;

UPDATE mcq_questions q SET current_revision=r.id
FROM mcq_revisions r
WHERE q.source='Exam Prep demo v1' AND q.current_revision IS NULL
  AND r.question_id=q.id AND r.id=md5(q.id::text || ':demo-revision')::uuid;
