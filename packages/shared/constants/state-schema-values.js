import schema from './state-schema.json'

export const defaultOf = (file, field) => schema[file][field].default

export const valuesOf = (file, field) => schema[file][field].values
