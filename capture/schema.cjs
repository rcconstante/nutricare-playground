// Read the adjacent app's migration in an empty in-memory database.
// No hosted connections, data rows, defaults, procedure bodies or secrets are exported.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../../nutricare');
const { PGlite } = require(
  require.resolve('@electric-sql/pglite', { paths: [root] }),
);

async function generate() {
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon; create role authenticated;
      create schema auth; create schema storage;
      create function auth.uid() returns uuid language sql as $$select null::uuid$$;
      create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,raw_user_meta_data jsonb);
      create table storage.buckets(id text,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
      create table storage.objects(bucket_id text,name text,created_at timestamptz default now());
      create schema realtime;
      create table realtime.messages(extension text);
      create function realtime.topic() returns text language sql as $$ select current_setting('test.topic',true) $$;
      create table realtime.sent(payload jsonb,event text,topic text,private boolean);
      create function realtime.send(jsonb,text,text,boolean) returns void language sql as $$ insert into realtime.sent values($1,$2,$3,$4) $$;
    `);
    const dir = path.join(root, 'supabase/migrations');
    for (const file of fs
      .readdirSync(dir)
      .filter((f) => f.endsWith('.sql'))
      .sort()) {
      await db.exec(fs.readFileSync(path.join(dir, file), 'utf8'));
    }
    const { rows } = await db.query(`
      select c.relname as relation, a.attname as name, t.typname as type,
        a.attnotnull as required,
        exists(select 1 from pg_constraint p where p.conrelid=c.oid and p.contype='p' and a.attnum=any(p.conkey)) as pk,
        case when f.oid is not null then f.confrelid::regclass::text || '.' || b.attname end as reference
      from pg_class c
      join pg_attribute a on a.attrelid=c.oid
      join pg_type t on a.atttypid=t.oid
      left join pg_constraint f on f.conrelid=c.oid and f.contype='f' and a.attnum=any(f.conkey)
      left join pg_attribute b on b.attrelid=f.confrelid and b.attnum=f.confkey[array_position(f.conkey,a.attnum)]
      where c.relnamespace='nc'::regnamespace and c.relkind='r' and a.attnum>0 and not a.attisdropped
      order by c.relname,a.attnum
    `);
    const schema = {};
    for (const { relation, ...column } of rows)
      (schema[relation] ??= []).push(column);
    if (!rows.length) throw Error('No application tables found');
    const file = path.resolve(__dirname, '../app/database/schema.json');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(schema, null, 2) + '\n');
    console.log(
      Object.keys(schema).length,
      'tables,',
      rows.length,
      'columns,',
      rows.filter((r) => r.reference).length,
      'foreign keys',
    );
  } finally {
    await db.close();
  }
}
generate().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
