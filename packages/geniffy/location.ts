import { homedir } from 'node:os';
import { join } from 'node:path';

export const credentialsFile = join(homedir(), '.devrecall', 'app.env');
