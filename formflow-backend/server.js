const express = require('express')
const cors = require('cors')
const pool = require('./db')

const app = express()
const PORT = 5001

app.use(cors({
origin: 'http://localhost:5173'
}))

app.use(express.json())

// HOME
app.get('/', (req, res) => {
res.send('Welcome to FormFlow API!')
})

// API STATUS
app.get('/api/status', (req, res) => {
res.json({
message: 'FormFlow frontend successfully connected to backend!',
status: 'Connected'
})
})

// CREATE A FORM
app.post('/api/forms', async (req, res) => {
try {
const { title, description, slug } = req.body

if (!title || !slug) {
return res.status(400).json({
error: 'Title and slug are required'
})
}

const result = await pool.query(
`INSERT INTO forms (title, description, slug)
VALUES ($1, $2, $3)
RETURNING *`,
[title, description || null, slug]
)

res.status(201).json(result.rows[0])
} catch (error) {
console.error('Error creating form:', error.message)
res.status(500).json({
error: 'Failed to create form'
})
}
})

// GET ALL FORMS
app.get('/api/forms', async (req, res) => {
try {
const result = await pool.query(
'SELECT * FROM forms ORDER BY created_at DESC'
)

res.json(result.rows)
} catch (error) {
console.error('Error fetching forms:', error.message)
res.status(500).json({
error: 'Failed to fetch forms'
})
}
})

// PUBLISH OR UNPUBLISH A FORM
app.patch('/api/forms/:formId/publish', async (req, res) => {
try {
const { formId } = req.params
const { is_published } = req.body

if (!Number.isInteger(Number(formId)) || Number(formId) < 1) {
return res.status(400).json({
error: 'Invalid form ID'
})
}

if (typeof is_published !== 'boolean') {
return res.status(400).json({
error: 'is_published must be true or false'
})
}

const result = await pool.query(
`UPDATE forms
SET is_published = $1
WHERE id = $2
RETURNING *`,
[is_published, formId]
)

if (result.rows.length === 0) {
return res.status(404).json({
error: 'Form not found'
})
}

res.json(result.rows[0])
} catch (error) {
console.error('Error publishing form:', error.message)
res.status(500).json({
error: 'Failed to update form publication status'
})
}
})

// ALLOWED FIELD TYPES
const allowedFieldTypes = [
'text',
'email',
'number',
'textarea',
'dropdown',
'radio',
'checkbox'
]

const choiceFieldTypes = ['dropdown', 'radio', 'checkbox']

// VALIDATE FIELD DATA
function validateFieldData({ label, field_type, is_required, options }) {
if (typeof label !== 'string' || !label.trim()) {
return 'A field label is required'
}

if (!allowedFieldTypes.includes(field_type)) {
return 'Invalid field type'
}

if (is_required !== undefined && typeof is_required !== 'boolean') {
return 'is_required must be true or false'
}

if (choiceFieldTypes.includes(field_type)) {
if (
!Array.isArray(options) ||
options.length === 0 ||
options.some(option =>
typeof option !== 'string' || !option.trim()
)
) {
return 'This field type requires a list of non-empty options'
}
}

return null
}

// CREATE A FORM FIELD
app.post('/api/forms/:formId/fields', async (req, res) => {
try {
const { formId } = req.params
const { label, field_type, is_required, options } = req.body

if (!Number.isInteger(Number(formId)) || Number(formId) < 1) {
return res.status(400).json({
error: 'Invalid form ID'
})
}

const validationError = validateFieldData({
label,
field_type,
is_required,
options
})

if (validationError) {
return res.status(400).json({
error: validationError
})
}

const form = await pool.query(
'SELECT id FROM forms WHERE id = $1',
[formId]
)

if (form.rows.length === 0) {
return res.status(404).json({
error: 'Form not found'
})
}

const fieldOptions = choiceFieldTypes.includes(field_type)
? JSON.stringify(options)
: null

const result = await pool.query(
`INSERT INTO form_fields
(form_id, label, field_type, is_required, options)
VALUES ($1, $2, $3, $4, $5)
RETURNING *`,
[
formId,
label.trim(),
field_type,
is_required ?? false,
fieldOptions
]
)

res.status(201).json(result.rows[0])
} catch (error) {
console.error('Error creating field:', error.message)
res.status(500).json({
error: 'Failed to create form field'
})
}
})

// GET ALL FIELDS FOR A FORM
app.get('/api/forms/:formId/fields', async (req, res) => {
try {
const { formId } = req.params

if (!Number.isInteger(Number(formId)) || Number(formId) < 1) {
return res.status(400).json({
error: 'Invalid form ID'
})
}

const form = await pool.query(
'SELECT id FROM forms WHERE id = $1',
[formId]
)

if (form.rows.length === 0) {
return res.status(404).json({
error: 'Form not found'
})
}

const result = await pool.query(
'SELECT * FROM form_fields WHERE form_id = $1 ORDER BY id ASC',
[formId]
)

res.json(result.rows)
} catch (error) {
console.error('Error fetching form fields:', error.message)
res.status(500).json({
error: 'Failed to fetch form fields'
})
}
})

// UPDATE A FORM FIELD
app.put('/api/forms/:formId/fields/:fieldId', async (req, res) => {
try {
const { formId, fieldId } = req.params
const { label, field_type, is_required, options } = req.body

if (
!Number.isInteger(Number(formId)) || Number(formId) < 1 ||
!Number.isInteger(Number(fieldId)) || Number(fieldId) < 1
) {
return res.status(400).json({
error: 'Invalid form or field ID'
})
}

const validationError = validateFieldData({
label,
field_type,
is_required,
options
})

if (validationError) {
return res.status(400).json({
error: validationError
})
}

const fieldOptions = choiceFieldTypes.includes(field_type)
? JSON.stringify(options)
: null

const result = await pool.query(
`UPDATE form_fields
SET label = $1,
field_type = $2,
is_required = $3,
options = $4
WHERE id = $5 AND form_id = $6
RETURNING *`,
[
label.trim(),
field_type,
is_required ?? false,
fieldOptions,
fieldId,
formId
]
)

if (result.rows.length === 0) {
return res.status(404).json({
error: 'Form field not found'
})
}

res.json(result.rows[0])
} catch (error) {
console.error('Error updating field:', error.message)
res.status(500).json({
error: 'Failed to update form field'
})
}
})

// DELETE A FORM FIELD
app.delete('/api/forms/:formId/fields/:fieldId', async (req, res) => {
try {
const { formId, fieldId } = req.params

if (
!Number.isInteger(Number(formId)) || Number(formId) < 1 ||
!Number.isInteger(Number(fieldId)) || Number(fieldId) < 1
) {
return res.status(400).json({
error: 'Invalid form or field ID'
})
}

const result = await pool.query(
`DELETE FROM form_fields
WHERE id = $1 AND form_id = $2
RETURNING id`,
[fieldId, formId]
)

if (result.rows.length === 0) {
return res.status(404).json({
error: 'Form field not found'
})
}

res.json({
message: 'Form field deleted successfully'
})
} catch (error) {
console.error('Error deleting field:', error.message)
res.status(500).json({
error: 'Failed to delete form field'
})
}
})

// GET A PUBLISHED FORM USING ITS SLUG
app.get('/api/public/forms/:slug', async (req, res) => {
try {
const { slug } = req.params

const formResult = await pool.query(
`SELECT id, title, description, slug
FROM forms
WHERE slug = $1 AND is_published = TRUE`,
[slug]
)

if (formResult.rows.length === 0) {
return res.status(404).json({
error: 'Published form not found'
})
}

const form = formResult.rows[0]

const fieldsResult = await pool.query(
`SELECT id, label, field_type, is_required, options
FROM form_fields
WHERE form_id = $1
ORDER BY id ASC`,
[form.id]
)

res.json({
...form,
fields: fieldsResult.rows
})
} catch (error) {
console.error('Error fetching public form:', error.message)
res.status(500).json({
error: 'Failed to load public form'
})
}
})

// CHECK WHETHER AN ANSWER IS EMPTY
function isEmptyAnswer(value) {
return (
value === undefined ||
value === null ||
(typeof value === 'string' && !value.trim()) ||
(Array.isArray(value) && value.length === 0)
)
}

// SUBMIT A RESPONSE TO A PUBLISHED FORM
app.post('/api/public/forms/:slug/responses', async (req, res) => {
let client

try {
const { slug } = req.params
const { respondent_name, respondent_email, answers } = req.body

if (
!answers ||
typeof answers !== 'object' ||
Array.isArray(answers)
) {
return res.status(400).json({
error: 'Answers must be provided as an object'
})
}

const formResult = await pool.query(
`SELECT id
FROM forms
WHERE slug = $1 AND is_published = TRUE`,
[slug]
)

if (formResult.rows.length === 0) {
return res.status(404).json({
error: 'Published form not found'
})
}

const formId = formResult.rows[0].id

const fieldsResult = await pool.query(
`SELECT id, label, field_type, is_required, options
FROM form_fields
WHERE form_id = $1
ORDER BY id ASC`,
[formId]
)

const fields = fieldsResult.rows
const fieldIds = fields.map(field => String(field.id))

// Reject answers belonging to fields outside this form.
const submittedIds = Object.keys(answers)

if (submittedIds.some(id => !fieldIds.includes(id))) {
return res.status(400).json({
error: 'One or more submitted fields are invalid'
})
}

// Validate required fields and answer types.
for (const field of fields) {
const answer = answers[String(field.id)]

if (field.is_required && isEmptyAnswer(answer)) {
return res.status(400).json({
error: `${field.label} is required`
})
}

if (isEmptyAnswer(answer)) {
continue
}

if (choiceFieldTypes.includes(field.field_type)) {
const options = field.options || []

if (field.field_type === 'checkbox') {
if (
!Array.isArray(answer) ||
answer.some(value =>
typeof value !== 'string' || !options.includes(value)
)
) {
return res.status(400).json({
error: `Invalid answer for ${field.label}`
})
}
} else if (
typeof answer !== 'string' ||
!options.includes(answer)
) {
return res.status(400).json({
error: `Invalid answer for ${field.label}`
})
}
} else {
if (typeof answer !== 'string' && typeof answer !== 'number') {
return res.status(400).json({
error: `Invalid answer for ${field.label}`
})
}

if (
field.field_type === 'number' &&
!Number.isFinite(Number(answer))
) {
return res.status(400).json({
error: `${field.label} must be a valid number`
})
}

if (
field.field_type === 'email' &&
!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(answer))
) {
return res.status(400).json({
error: `Please enter a valid email address for ${field.label}`
})
}
}
}

// Save the response and all its answers in one transaction.
client = await pool.connect()

await client.query('BEGIN')

const responseResult = await client.query(
`INSERT INTO responses
(form_id, respondent_name, respondent_email)
VALUES ($1, $2, $3)
RETURNING id, form_id, respondent_name, respondent_email, submitted_at`,
[
formId,
typeof respondent_name === 'string'
? respondent_name.trim() || null
: null,
typeof respondent_email === 'string'
? respondent_email.trim() || null
: null
]
)

const savedResponse = responseResult.rows[0]

for (const field of fields) {
const answer = answers[String(field.id)]

if (isEmptyAnswer(answer)) {
continue
}

const answerValue = Array.isArray(answer)
? JSON.stringify(answer)
: String(answer)

await client.query(
`INSERT INTO response_answers
(response_id, field_id, answer_value)
VALUES ($1, $2, $3)`,
[
savedResponse.id,
field.id,
answerValue
]
)
}

await client.query('COMMIT')

res.status(201).json({
message: 'Response submitted successfully',
response: savedResponse
})

} catch (error) {
if (client) {
await client.query('ROLLBACK')
}

console.error('Error submitting response:', error.message)

res.status(500).json({
error: 'Failed to submit response'
})
} finally {
if (client) {
client.release()
}
}
})

// DATABASE CONNECTION CHECK
pool.query('SELECT NOW()', (err, result) => {
if (err) {
console.error('Database connection failed:', err.message)
} else {
console.log('PostgreSQL connected successfully!')
console.log('Database time:', result.rows[0].now)
}
})

// START SERVER
app.listen(PORT, () => {
console.log(`FormFlow server running on port ${PORT}`)
})