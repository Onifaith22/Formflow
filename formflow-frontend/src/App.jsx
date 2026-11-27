import { useEffect, useState } from 'react'
import { Pencil, Trash2, Copy } from 'lucide-react'
import './App.css'

const API_URL = ''

function App() {
const [apiStatus, setApiStatus] = useState('Checking connection...')
const [currentPage, setCurrentPage] = useState('home')

const [formTitle, setFormTitle] = useState('')
const [formDescription, setFormDescription] = useState('')
const [createdForm, setCreatedForm] = useState(null)
const [saving, setSaving] = useState(false)
const [error, setError] = useState('')

const [fields, setFields] = useState([])
const [fieldLabel, setFieldLabel] = useState('')
const [fieldType, setFieldType] = useState('text')
const [fieldRequired, setFieldRequired] = useState(false)
const [fieldOptions, setFieldOptions] = useState('')
const [fieldError, setFieldError] = useState('')
const [addingField, setAddingField] = useState(false)

const [editingFieldId, setEditingFieldId] = useState(null)
const [editLabel, setEditLabel] = useState('')
const [editType, setEditType] = useState('text')
const [editRequired, setEditRequired] = useState(false)
const [editOptions, setEditOptions] = useState('')

// Publishing states
const [publishing, setPublishing] = useState(false)
const [publishError, setPublishError] = useState('')
const [linkCopied, setLinkCopied] = useState(false)

// Public form states
const [publicSlug] = useState(() => {
const match = window.location.pathname.match(/^\/form\/([^/]+)\/?$/)
return match ? decodeURIComponent(match[1]) : null
})

const [publicForm, setPublicForm] = useState(null)
const [publicAnswers, setPublicAnswers] = useState({})
const [respondentName, setRespondentName] = useState('')
const [respondentEmail, setRespondentEmail] = useState('')
const [loadingPublicForm, setLoadingPublicForm] = useState(false)
const [submittingResponse, setSubmittingResponse] = useState(false)
const [publicError, setPublicError] = useState('')
const [submissionSuccess, setSubmissionSuccess] = useState(false)

useEffect(() => {
fetch(`${API_URL}/api/status`)
.then(response => response.json())
.then(data => setApiStatus(data.message))
.catch(error => {
console.error('Connection failed:', error)
setApiStatus('Could not connect to backend')
})
}, [])

useEffect(() => {
if (!createdForm) return

fetch(`${API_URL}/api/forms/${createdForm.id}/fields`)
.then(response => {
if (!response.ok) {
throw new Error('Could not load form fields')
}
return response.json()
})
.then(data => setFields(data))
.catch(error => {
console.error('Error loading fields:', error)
})
}, [createdForm])

// Load a published form when someone visits its public URL
useEffect(() => {
if (!publicSlug) return

async function loadPublicForm() {
setLoadingPublicForm(true)
setPublicError('')

try {
const response = await fetch(
`${API_URL}/api/public/forms/${encodeURIComponent(publicSlug)}`
)

const data = await response.json()

if (!response.ok) {
throw new Error(data.error || 'Could not load this form')
}

setPublicForm(data)
} catch (error) {
setPublicError(error.message)
} finally {
setLoadingPublicForm(false)
}
}

loadPublicForm()
}, [publicSlug])

async function handleCreateForm(event) {
event.preventDefault()
setSaving(true)
setError('')

const slug = formTitle
.toLowerCase()
.trim()
.replace(/[^a-z0-9]+/g, '-')
.replace(/^-|-$/g, '') + '-' + Date.now()

try {
const response = await fetch(`${API_URL}/api/forms`, {
method: 'POST',
headers: {
'Content-Type': 'application/json'
},
body: JSON.stringify({
title: formTitle,
description: formDescription,
slug
})
})

const data = await response.json()

if (!response.ok) {
throw new Error(data.error || 'Could not create form')
}

setFields([])
setCreatedForm(data)
setCurrentPage('builder')
} catch (error) {
setError(error.message)
} finally {
setSaving(false)
}
}

async function handleAddField(event) {
event.preventDefault()
setAddingField(true)
setFieldError('')

const choiceTypes = ['dropdown', 'radio', 'checkbox']

const options = choiceTypes.includes(fieldType)
? fieldOptions.split(',').map(option => option.trim()).filter(Boolean)
: null

try {
const response = await fetch(
`${API_URL}/api/forms/${createdForm.id}/fields`,
{
method: 'POST',
headers: {
'Content-Type': 'application/json'
},
body: JSON.stringify({
label: fieldLabel,
field_type: fieldType,
is_required: fieldRequired,
options
})
}
)

const data = await response.json()

if (!response.ok) {
throw new Error(data.error || 'Could not add field')
}

setFields(previousFields => [...previousFields, data])
setFieldLabel('')
setFieldOptions('')
setFieldRequired(false)
setFieldType('text')
} catch (error) {
setFieldError(error.message)
} finally {
setAddingField(false)
}
}

const handleEditField = (field) => {
setEditingFieldId(field.id)
setEditLabel(field.label)
setEditType(field.field_type)
setEditRequired(field.is_required)
setEditOptions(field.options ? field.options.join(', ') : '')
}

const handleUpdateField = async (fieldId) => {
try {
const options = ['dropdown', 'radio', 'checkbox'].includes(editType)
? editOptions.split(',').map(option => option.trim()).filter(Boolean)
: null

const response = await fetch(
`${API_URL}/api/forms/${createdForm.id}/fields/${fieldId}`,
{
method: 'PUT',
headers: {
'Content-Type': 'application/json'
},
body: JSON.stringify({
label: editLabel,
field_type: editType,
is_required: editRequired,
options
})
}
)

const data = await response.json()

if (!response.ok) {
throw new Error(data.error || 'Failed to update question')
}

const refreshedResponse = await fetch(
`${API_URL}/api/forms/${createdForm.id}/fields`
)

if (!refreshedResponse.ok) {
throw new Error('Question updated, but could not reload fields')
}

const refreshedFields = await refreshedResponse.json()

setFields(refreshedFields)
setEditingFieldId(null)

} catch (err) {
setFieldError(err.message)
}
}

const handleDeleteField = async (fieldId) => {
if (!window.confirm('Are you sure you want to delete this question?')) return

try {
const response = await fetch(
`${API_URL}/api/forms/${createdForm.id}/fields/${fieldId}`,
{ method: 'DELETE' }
)

const data = await response.json()

if (!response.ok) {
throw new Error(data.error || 'Failed to delete question')
}

setFields(fields.filter(field => field.id !== fieldId))
} catch (err) {
setFieldError(err.message)
}
}

function handleCreateAnotherForm() {
setFormTitle('')
setFormDescription('')
setCreatedForm(null)
setFields([])
setCurrentPage('create')
}

// Publish or unpublish the current form
async function handlePublishForm() {
setPublishing(true)
setPublishError('')
setLinkCopied(false)

const nextStatus = !createdForm.is_published

try {
const response = await fetch(
`${API_URL}/api/forms/${createdForm.id}/publish`,
{
method: 'PATCH',
headers: {
'Content-Type': 'application/json'
},
body: JSON.stringify({
is_published: nextStatus
})
}
)

const data = await response.json()

if (!response.ok) {
throw new Error(data.error || 'Could not update publication status')
}

setCreatedForm(previous => ({
...previous,
...data
}))
} catch (error) {
setPublishError(error.message)
} finally {
setPublishing(false)
}
}

const publicFormUrl = createdForm
? `${window.location.origin}/form/${createdForm.slug}`
: ''

async function handleCopyLink() {
try {
await navigator.clipboard.writeText(publicFormUrl)
setLinkCopied(true)
} catch (error) {
setPublishError('Could not copy the link. You can copy it directly instead.')
}
}

// Update an answer in the public form
function handlePublicAnswerChange(fieldId, value) {
setPublicAnswers(previous => ({
...previous,
[fieldId]: value
}))
}

// Submit a completed public form
async function handlePublicSubmit(event) {
event.preventDefault()
setSubmittingResponse(true)
setPublicError('')

try {
const response = await fetch(
`${API_URL}/api/public/forms/${encodeURIComponent(publicSlug)}/responses`,
{
method: 'POST',
headers: {
'Content-Type': 'application/json'
},
body: JSON.stringify({
respondent_name: respondentName,
respondent_email: respondentEmail,
answers: publicAnswers
})
}
)

const data = await response.json()

if (!response.ok) {
throw new Error(data.error || 'Could not submit your response')
}

setSubmissionSuccess(true)
} catch (error) {
setPublicError(error.message)
} finally {
setSubmittingResponse(false)
}
}

// Render a public form when its shareable URL is opened
if (publicSlug) {
return (
<main className="app">
<section className="public-form-section">
<div className="public-form-card">
<a href="/" className="logo">
<span className="logo-icon">F</span>
FormFlow
</a>

{loadingPublicForm ? (
<p>Loading form...</p>
) : publicError && !publicForm ? (
<div>
<h1>Form unavailable</h1>
<p>{publicError}</p>
<a href="/">Return to FormFlow</a>
</div>
) : submissionSuccess ? (
<div className="submission-success">
<h1>Response submitted!</h1>
<p>Thank you. Your response has been recorded.</p>
<a href="/">Return to FormFlow</a>
</div>
) : publicForm ? (
<>
<div className="public-form-heading">
<h1>{publicForm.title}</h1>
<p>
{publicForm.description ||
'Please complete the form below.'}
</p>
</div>

<form onSubmit={handlePublicSubmit}>
<div className="public-respondent-details">
<label htmlFor="respondentName">Your name (optional)</label>
<input
id="respondentName"
type="text"
value={respondentName}
onChange={event => setRespondentName(event.target.value)}
placeholder="Enter your name"
/>

<label htmlFor="respondentEmail">Email address (optional)</label>
<input
id="respondentEmail"
type="email"
value={respondentEmail}
onChange={event => setRespondentEmail(event.target.value)}
placeholder="Enter your email"
/>
</div>

<div className="public-fields">
{publicForm.fields.map((field, index) => (
<div className="public-field" key={field.id}>
<label>
{index + 1}. {field.label}
{field.is_required && <span> *</span>}
</label>

{field.field_type === 'textarea' ? (
<textarea
required={field.is_required}
value={publicAnswers[field.id] || ''}
onChange={event =>
handlePublicAnswerChange(field.id, event.target.value)
}
placeholder="Your answer"
/>
) : field.field_type === 'dropdown' ? (
<select
required={field.is_required}
value={publicAnswers[field.id] || ''}
onChange={event =>
handlePublicAnswerChange(field.id, event.target.value)
}
>
<option value="">Select an option</option>
{(field.options || []).map(option => (
<option key={option} value={option}>
{option}
</option>
))}
</select>
) : field.field_type === 'radio' ? (
<div className="public-choice-options">
{(field.options || []).map(option => (
<label key={option}>
<input
type="radio"
name={`field-${field.id}`}
value={option}
required={field.is_required}
checked={publicAnswers[field.id] === option}
onChange={event =>
handlePublicAnswerChange(field.id, event.target.value)
}
/>
{option}
</label>
))}
</div>
) : field.field_type === 'checkbox' ? (
<div className="public-choice-options">
{(field.options || []).map(option => {
const selected = publicAnswers[field.id] || []

return (
<label key={option}>
<input
type="checkbox"
value={option}
checked={selected.includes(option)}
onChange={event => {
const updated = event.target.checked
? [...selected, option]
: selected.filter(item => item !== option)

handlePublicAnswerChange(field.id, updated)
}}
/>
{option}
</label>
)
})}
{field.is_required && (
<small>Select at least one option.</small>
)}
</div>
) : (
<input
type={['text', 'email', 'number'].includes(field.field_type)
? field.field_type
: 'text'}
required={field.is_required}
value={publicAnswers[field.id] || ''}
onChange={event =>
handlePublicAnswerChange(field.id, event.target.value)
}
placeholder="Your answer"
/>
)}
</div>
))}
</div>

{publicError && <p className="form-error">{publicError}</p>}

<button
type="submit"
className="primary-button"
disabled={submittingResponse}
>
{submittingResponse ? 'Submitting...' : 'Submit response →'}
</button>
</form>
</>
) : null}
</div>
</section>
</main>
)
}

return (
<main className="app">
<nav className="navbar">
<a
href="#home"
className="logo"
onClick={() => setCurrentPage('home')}
>
<span className="logo-icon">F</span>
FormFlow
</a>

<div className="nav-links">
<a href="#features" onClick={() => setCurrentPage('home')}>
Features
</a>
<a href="#how-it-works">How it works</a>
</div>

<div className="nav-actions">
<span className="login-link">{apiStatus}</span>
<button
className="nav-button"
onClick={() => setCurrentPage('create')}
>
Create form
</button>
</div>
</nav>

{currentPage === 'home' && (
<>
<section className="hero">
<div className="hero-content">
<span className="eyebrow">✦ FORMS MADE SIMPLE</span>

<h1>
Create forms.
<br />
<span>Collect insights.</span>
</h1>

<p>
Build beautiful forms, share them with anyone,
and manage every response in one place.
</p>

<div className="hero-actions">
<button
className="primary-button"
onClick={() => setCurrentPage('create')}
>
Create your first form <span>→</span>
</button>

<a href="#features" className="secondary-button">
Explore features
</a>
</div>

<div className="hero-note">{apiStatus}</div>
</div>

<div className="hero-preview">
<div className="preview-top">
<span className="preview-dot"></span>
<span className="preview-dot"></span>
<span className="preview-dot"></span>
<span className="preview-label">FORM PREVIEW</span>
</div>

<div className="preview-content">
<span className="preview-tag">NEW FORM</span>
<h2>Get to know you</h2>
<p>We'd love to hear a little about you.</p>

<label>Your name</label>
<div className="fake-input">Enter your name</div>

<label>Email address</label>
<div className="fake-input">you@example.com</div>

<label>Tell us something about yourself</label>
<div className="fake-input message-input">
Write your response...
</div>

<button className="preview-submit" type="button">
Submit response →
</button>
</div>
</div>
</section>

<section className="features" id="features">
<div className="section-heading">
<span className="eyebrow">BUILT FOR SIMPLICITY</span>
<h2>Everything you need to collect responses.</h2>
<p>From your first question to your latest response.</p>
</div>

<div className="feature-grid">
<article className="feature-card">
<span className="feature-icon">✎</span>
<h3>Create forms</h3>
<p>Build forms with the questions and fields you need.</p>
</article>

<article className="feature-card">
<span className="feature-icon">↗</span>
<h3>Share anywhere</h3>
<p>Share a link and let people respond from anywhere.</p>
</article>

<article className="feature-card">
<span className="feature-icon">▤</span>
<h3>Manage responses</h3>
<p>Keep your submissions organised in one place.</p>
</article>
</div>
</section>
</>
)}

{currentPage === 'create' && (
<section className="create-section">
<div className="create-card">
<span className="eyebrow">✦ GET STARTED</span>
<h1>Create a new form</h1>
<p>Give your form a name and a short description.</p>

<form onSubmit={handleCreateForm}>
<label htmlFor="formTitle">Form title</label>
<input
id="formTitle"
type="text"
placeholder="e.g. Customer Feedback"
value={formTitle}
onChange={event => setFormTitle(event.target.value)}
required
/>

<label htmlFor="formDescription">Description</label>
<textarea
id="formDescription"
placeholder="What is this form about?"
value={formDescription}
onChange={event => setFormDescription(event.target.value)}
/>

{error && <p className="form-error">{error}</p>}

<div className="create-actions">
<button
type="button"
className="secondary-action"
onClick={() => setCurrentPage('home')}
>
Cancel
</button>

<button
type="submit"
className="primary-button"
disabled={saving}
>
{saving ? 'Creating...' : 'Continue →'}
</button>
</div>
</form>
</div>
</section>
)}

{currentPage === 'builder' && createdForm && (
<section className="builder-section">
<div className="builder-card">
<div className="builder-topbar">
<span className="eyebrow">✦ FORM BUILDER</span>

<div className="builder-publish-actions">
{createdForm.is_published ? (
<button
type="button"
className="secondary-action"
onClick={handlePublishForm}
disabled={publishing}
>
{publishing ? 'Updating...' : 'Unpublish'}
</button>
) : (
<>
<button
type="button"
className="primary-button"
onClick={handlePublishForm}
disabled={publishing || fields.length === 0}
>
{publishing ? 'Publishing...' : 'Publish'}
</button>

{fields.length === 0 && (
<span className="publish-hint">
Add a question to publish
</span>
)}
</>
)}
</div>
</div>

<h1>{createdForm.title}</h1>

<p>
{createdForm.description ||
'Build your form by adding questions below.'}
</p>

{createdForm.is_published && (
<div className="publish-section">
<div className="share-link-row">
<a
href={publicFormUrl}
target="_blank"
rel="noreferrer"
className="form-url-link"
>
{publicFormUrl}
</a>
<button
type="button"
onClick={handleCopyLink}
className="copy-link-icon"
title="Copy form link"
aria-label="Copy form link"
>
<Copy size={18} />
</button>
</div>
</div>
)}


{publishError && (
<p className="form-error">{publishError}</p>
)}
<div className="field-list">
<h2>Your questions</h2>

{fields.length === 0 ? (
<p className="empty-fields">
No questions added yet. Add your first question below.
</p>
) : (
fields.map((field, index) => (
<div className="field-item" key={field.id}>
{editingFieldId === field.id ? (
<div className="field-edit-form">
<input
value={editLabel}
onChange={(e) => setEditLabel(e.target.value)}
placeholder="Question label"
/>

<select
value={editType}
onChange={(e) => setEditType(e.target.value)}
>
<option value="text">Text</option>
<option value="email">Email</option>
<option value="number">Number</option>
<option value="textarea">Textarea</option>
<option value="dropdown">Dropdown</option>
<option value="radio">Radio</option>
<option value="checkbox">Checkbox</option>
</select>

{['dropdown', 'radio', 'checkbox'].includes(editType) && (
<input
value={editOptions}
onChange={(e) => setEditOptions(e.target.value)}
placeholder="Options separated by commas"
/>
)}

<label>
<input
type="checkbox"
checked={editRequired}
onChange={(e) => setEditRequired(e.target.checked)}
/>
Required
</label>

<div className="field-actions">
<button
type="button"
onClick={() => handleUpdateField(field.id)}
>
Save changes
</button>

<button
type="button"
onClick={() => setEditingFieldId(null)}
>
Cancel
</button>
</div>
</div>
) : (
<>
<div>
<strong>
{index + 1}. {field.label}
</strong>

<span>
{field.field_type}
{field.is_required ? ' · Required' : ' · Optional'}
</span>

{Array.isArray(field.options) &&
field.options.length > 0 && (
<p className="field-options">
Options: {field.options.join(', ')}
</p>
)}
</div>

<div className="field-actions">
<button
type="button"
onClick={() => handleEditField(field)}
className="icon-button edit-button"
title="Edit question"
aria-label="Edit question"
>
<Pencil size={17} />
</button>

<button
type="button"
onClick={() => handleDeleteField(field.id)}
className="icon-button delete-button"
title="Delete question"
aria-label="Delete question"
>
<Trash2 size={17} />
</button>
</div>
</>
)}
</div>
))
)}
</div>

<form className="field-form" onSubmit={handleAddField}>
<h2>Add a question</h2>

<label htmlFor="fieldLabel">
Question or field label
</label>
<input
id="fieldLabel"
type="text"
placeholder="e.g. What is your name?"
value={fieldLabel}
onChange={event => setFieldLabel(event.target.value)}
required
/>

<label htmlFor="fieldType">Field type</label>
<select
id="fieldType"
value={fieldType}
onChange={event => setFieldType(event.target.value)}
>
<option value="text">Short text</option>
<option value="email">Email</option>
<option value="number">Number</option>
<option value="textarea">Long text</option>
<option value="dropdown">Dropdown</option>
<option value="radio">Multiple choice</option>
<option value="checkbox">Checkboxes</option>
</select>

{['dropdown', 'radio', 'checkbox'].includes(fieldType) && (
<>
<label htmlFor="fieldOptions">
Options (separate with commas)
</label>
<input
id="fieldOptions"
type="text"
placeholder="Excellent, Good, Average, Poor"
value={fieldOptions}
onChange={event => setFieldOptions(event.target.value)}
required
/>
</>
)}

<label className="required-toggle">
<input
type="checkbox"
checked={fieldRequired}
onChange={event => setFieldRequired(event.target.checked)}
/>
Make this question required
</label>

{fieldError && <p className="form-error">{fieldError}</p>}

<button
type="submit"
className="primary-button"
disabled={addingField}
>
{addingField ? 'Adding...' : '+ Add question'}
</button>
</form>

<div className="builder-footer">
<button
type="button"
className="secondary-action"
onClick={handleCreateAnotherForm}
>
Create another form
</button>
</div>
</div>
</section>
)}
</main>
)
}

export default App