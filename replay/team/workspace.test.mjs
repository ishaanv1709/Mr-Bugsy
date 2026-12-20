import test from 'node:test'
import {controls} from './controls.mjs'
for (const [rule, check] of Object.entries(controls)) test(rule, check)
