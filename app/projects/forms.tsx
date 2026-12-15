'use client'

import { useActionState } from 'react'
import { addProjectMember, saveProject, saveProjectTask } from './actions'

const input = 'block min-h-11 w-full rounded-lg border border-slate-300 px-3 py-2'
const button = 'min-h-11 rounded-lg bg-emerald-700 px-4 font-semibold text-white disabled:opacity-50'

export function CreateProjectForm() {
  const [message, action, busy] = useActionState(saveProject, '')
  return <form action={action} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
    <h2 className="text-lg font-bold">Propose a project</h2>
    <label>Title<input required name="title" maxLength={180} className={input} /></label>
    <label>Description<textarea name="description" maxLength={2000} rows={3} className={input} /></label>
    <button className={button} disabled={busy}>{busy ? 'Creating…' : 'Create project'}</button>
    {message && <p role="status">{message}</p>}
  </form>
}

export function AddProjectMemberForm({ project }: { project: string }) {
  const [message, action, busy] = useActionState(addProjectMember, '')
  return <form action={action} className="mt-4 space-y-2">
    <input name="project" value={project} type="hidden" />
    <label>Student registration ID<input required name="registration" maxLength={80} className={input} /></label>
    <button className={button} disabled={busy}>{busy ? 'Saving…' : 'Add team member'}</button>
    {message && <p role="status">{message}</p>}
  </form>
}

export function ProjectTaskForm({ project, task }: { project?: string; task?: { id: string; status: string } }) {
  const [message, action, busy] = useActionState(saveProjectTask, '')
  return <form action={action} className="space-y-2">
    {task ? <>
      <input type="hidden" name="task" value={task.id} />
      <label>Task status<select name="status" defaultValue={task.status} className={input}>
        <option value="OPEN">Open</option>
        <option value="IN_PROGRESS">In progress</option>
        <option value="DONE">Done</option>
      </select></label>
    </> : <>
      <input type="hidden" name="project" value={project} />
      <label>Task title<input required name="title" maxLength={180} className={input} /></label>
      <label>Assignee registration ID<input required name="registration" maxLength={80} className={input} /></label>
      <label>Due date<input type="date" name="due" className={input} /></label>
    </>}
    <button className={button} disabled={busy}>{busy ? 'Saving…' : task ? 'Save status' : 'Assign task'}</button>
    {message && <p role="status">{message}</p>}
  </form>
}
