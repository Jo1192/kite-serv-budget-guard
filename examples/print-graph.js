import { servGraph, validateGraph } from '../src/graph.js';

console.log(JSON.stringify(servGraph, null, 2));
const problems = validateGraph();
console.log(problems.length === 0 ? 'graph OK' : `graph problems: ${problems.join(', ')}`);
