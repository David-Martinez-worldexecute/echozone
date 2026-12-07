export type DatabaseConfig = Readonly<{
  host: '127.0.0.1'; port: 55432; database: 'echozone_phase5_qa'; user: 'echozone_qa'; password: string;
}>;
const fail: () => never = () => { throw new TypeError('Explicit QA database configuration required.'); };
const KEYS = ['host','port','database','user','password'];
/** Explicit local QA target only. No environment, files, URL or credential defaults. */
export function parseDatabaseConfig(input: unknown): DatabaseConfig {
  try {
    if (input === null || typeof input !== 'object' || Array.isArray(input)) fail();
    const prototype = Object.getPrototypeOf(input);
    if (prototype !== Object.prototype && prototype !== null) fail();
    const keys = Reflect.ownKeys(input);
    if (keys.length !== KEYS.length || keys.some(key => typeof key !== 'string' || !KEYS.includes(key))) fail();
    const values: Record<string, unknown> = Object.create(null);
    for (const key of KEYS) {
      const descriptor = Object.getOwnPropertyDescriptor(input, key);
      if (!descriptor || !Object.hasOwn(descriptor, 'value')) fail();
      values[key] = descriptor.value;
    }
    if (values.host !== '127.0.0.1' || values.port !== 55432 || values.database !== 'echozone_phase5_qa' || values.user !== 'echozone_qa') fail();
    const password = values.password;
    if (typeof password !== 'string' || password.length < 16 || password.length > 256 || /[\u0000-\u001f\u007f]/.test(password)) fail();
    const config: DatabaseConfig = {host:'127.0.0.1',port:55432,database:'echozone_phase5_qa',user:'echozone_qa',password};
    Object.defineProperty(config, 'password', {enumerable:false});
    return Object.freeze(config);
  } catch { return fail(); }
}
