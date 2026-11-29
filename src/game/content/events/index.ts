import type { EventTemplate } from '../../types'
import { CONSEQUENCES } from './consequences'
import { COVERT } from './covert'
import { FAVOURS } from './favours'
import { sponsorship } from './opening'
import { SOCIETY } from './society'

export const ALL_EVENTS: EventTemplate[] = [sponsorship, ...SOCIETY, ...FAVOURS, ...COVERT, ...CONSEQUENCES]
