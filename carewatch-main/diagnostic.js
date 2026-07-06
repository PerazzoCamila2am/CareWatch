const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://ndpojgsvfftxnzzhkxpy.supabase.co';
const supabaseAnonKey = 'sb_publishable_3sNxlbaV6PTL5eQtfiUcfQ_Dox8GYOh';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function run() {
  console.log('Consultando tabla public.users...');
  const { data: users, error: err1 } = await supabase.from('users').select('*');
  if (err1) {
    console.error('Error al consultar users:', err1);
  } else {
    console.log('Usuarios en public.users:', JSON.stringify(users, null, 2));
  }

  console.log('\nConsultando tabla public.relationships...');
  const { data: rels, error: err2 } = await supabase.from('relationships').select('*');
  if (err2) {
    console.error('Error al consultar relationships:', err2);
  } else {
    console.log('Relaciones en public.relationships:', JSON.stringify(rels, null, 2));
  }
}

run();
