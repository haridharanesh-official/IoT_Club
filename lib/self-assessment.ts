export const assessmentOptions = {
  knowledge: ["Complete beginner","Basic knowledge","Intermediate","Advanced"],
  experience: ["No experience","Self-learning","Workshops and training","Hands-on development","Internship or industry experience"],
  interests: ["IoT","Embedded Systems","Robotics and Automation","AI and Machine Learning","Electronics and Hardware","Web Development","App Development","Cloud Computing","Networking and Cybersecurity","PCB Design","Research and Innovation","UI/UX Design"],
  skills: ["C","C++","Python","Java","JavaScript","HTML and CSS","Arduino","ESP32 / ESP8266","Raspberry Pi","Sensors and Actuators","Git and GitHub","Linux","SQL","None yet"],
  projects: ["No previous projects","Academic projects","Personal projects","Hackathons","Real-world projects"],
  objectives: ["Learn new technologies","Build real-world projects","Participate in competitions","Research and development","Product development","Team collaboration","Leadership and mentorship"],
} as const

export const departments = ["Information Technology","Computer Science and Engineering","Electronics and Communication Engineering","Electrical and Electronics Engineering","Mechanical Engineering","Artificial Intelligence and Data Science","Cybersecurity"] as const

export const assessmentLabels = {
  knowledge: 'Technical Knowledge Level',
  experience: 'Technical Experience',
  interests: 'Areas of Interest',
  skills: 'Technical Skills',
  projects: 'Project Experience',
  objectives: 'Learning Objectives',
} as const

export const assessmentKeys = Object.keys(assessmentOptions) as Array<keyof typeof assessmentOptions>

export type Assessment = {
  knowledge: string
  experience: string
  interests: string[]
  skills: string[]
  projects: string
  objectives: string[]
}

export const emptyAssessment: Assessment = {
  knowledge: '', experience: '', interests: [], skills: [], projects: '', objectives: [],
}

export function isAssessment(value: unknown): value is Assessment {
  if (!value || typeof value !== 'object' || Object.keys(value).length !== assessmentKeys.length) return false
  const record = value as Record<string, unknown>
  return assessmentKeys.every((key) => {
    const choice = record[key]
    const options: readonly string[] = assessmentOptions[key]
    if (Array.isArray(emptyAssessment[key])) {
      return Array.isArray(choice) && choice.length > 0 && new Set(choice).size === choice.length
        && choice.every((item) => typeof item === 'string' && options.includes(item))
        && (key !== 'skills' || !choice.includes('None yet') || choice.length === 1)
    }
    return typeof choice === 'string' && options.includes(choice)
  })
}
