const { createClient } = require('@supabase/supabase-js');
const readline = require('readline');

// Credenciales directas del proyecto
const supabaseUrl = 'https://ndpojgsvfftxnzzhkxpy.supabase.co';
const supabaseAnonKey = 'sb_publishable_3sNxlbaV6PTL5eQtfiUcfQ_Dox8GYOh';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const askQuestion = (query) => {
  return new Promise((resolve) => {
    rl.question(query, (ans) => {
      resolve(ans.trim());
    });
  });
};

async function run() {
  console.log('\n==================================================');
  console.log('   CareWatch - VINCULADOR DE CUENTAS AUTOMÁTICO   ');
  console.log('==================================================\n');

  const emailElder = 'gaga@gaga.com';
  const emailCaregiver = 'abugaga@gaga.com';

  try {
    const passElder = await askQuestion(`Introduce la contraseña de la cuenta del Abuelo (${emailElder}): `);
    if (!passElder) {
      console.log('Operación cancelada.');
      rl.close();
      return;
    }

    const passCaregiver = await askQuestion(`Introduce la contraseña de la cuenta del Adulto Responsable (${emailCaregiver}): `);
    if (!passCaregiver) {
      console.log('Operación cancelada.');
      rl.close();
      return;
    }

    rl.close();

    console.log('\n[1/3] Iniciando sesión como Abuelo...');
    const { data: authElder, error: errElder } = await supabase.auth.signInWithPassword({
      email: emailElder,
      password: passElder
    });

    if (errElder) {
      throw new Error(`Fallo de autenticación del abuelo: ${errElder.message}`);
    }

    const uidElder = authElder.user.id;
    console.log(`-> Abuelo autenticado correctamente. ID: ${uidElder}`);

    console.log('Creando perfil público del abuelo en la tabla users...');
    const { error: errInsertElder } = await supabase
      .from('users')
      .insert({
        id: uidElder,
        name: 'Abuelo Gaga',
        email: emailElder,
        role: 'elder',
        phone: null
      });

    // Ignorar si ya existe (duplicate key)
    if (errInsertElder && !errInsertElder.message.includes('duplicate key') && !errInsertElder.code?.includes('23505')) {
      console.log('Nota/Error en perfil abuelo:', errInsertElder.message);
    } else {
      console.log('-> Perfil del abuelo listo en la tabla pública.');
    }

    // Cerrar sesión del abuelo e iniciar del familiar
    await supabase.auth.signOut();

    console.log('\n[2/3] Iniciando sesión como Adulto Responsable...');
    const { data: authCaregiver, error: errCaregiver } = await supabase.auth.signInWithPassword({
      email: emailCaregiver,
      password: passCaregiver
    });

    if (errCaregiver) {
      throw new Error(`Fallo de autenticación del familiar: ${errCaregiver.message}`);
    }

    const uidCaregiver = authCaregiver.user.id;
    console.log(`-> Familiar autenticado correctamente. ID: ${uidCaregiver}`);

    console.log('Creando perfil público del familiar en la tabla users...');
    const { error: errInsertCaregiver } = await supabase
      .from('users')
      .insert({
        id: uidCaregiver,
        name: 'abuelagaga',
        email: emailCaregiver,
        role: 'caregiver',
        phone: null
      });

    if (errInsertCaregiver && !errInsertCaregiver.message.includes('duplicate key') && !errInsertCaregiver.code?.includes('23505')) {
      console.log('Nota/Error en perfil familiar:', errInsertCaregiver.message);
    } else {
      console.log('-> Perfil del familiar listo en la tabla pública.');
    }

    console.log('\n[3/3] Creando la relación de vinculación en la base de datos...');
    const relId = `${uidElder}_${uidCaregiver}`;
    const { error: errRel } = await supabase
      .from('relationships')
      .insert({
        id: relId,
        elder_user_id: uidElder,
        caregiver_user_id: uidCaregiver,
        status: 'active'
      });

    if (errRel && !errRel.message.includes('duplicate key') && !errRel.code?.includes('23505')) {
      throw new Error(`Error al crear la relación: ${errRel.message}`);
    }

    console.log('\n==================================================');
    console.log('   ¡PROCESO COMPLETADO Y CUENTAS VINCULADAS!      ');
    console.log(`   Abuelo (${emailElder}) <---> Familiar (${emailCaregiver})`);
    console.log('==================================================\n');

  } catch (e) {
    console.error('\n❌ Ocurrió un error durante el proceso:', e.message || e);
  }
}

run();
