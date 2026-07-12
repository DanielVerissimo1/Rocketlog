import { PrismaClient, UserRole, DeliveryStatus } from '@prisma/client';
import { hash } from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting database seeding...');

  // Limpar os dados existentes (opcional, para evitar duplicações se rodar o seed várias vezes)
  await prisma.deliveryLog.deleteMany();
  await prisma.delivery.deleteMany();
  await prisma.user.deleteMany();

  // Senha padrão para os usuários de teste
  const passwordHash = await hash('1234567', 8);

  // 1. Criar 4 Usuários (2 vendedores, 2 clientes)
  const user1 = await prisma.user.create({
    data: {
      name: 'João Vendedor',
      email: 'joao.vendedor@example.com',
      password: passwordHash,
      role: UserRole.sale,
    },
  });

  const user2 = await prisma.user.create({
    data: {
      name: 'Ana Vendedora',
      email: 'ana.vendedora@example.com',
      password: passwordHash,
      role: UserRole.sale,
    },
  });

  const user3 = await prisma.user.create({
    data: {
      name: 'Daniel Verissimo',
      email: 'danielsantoss1300@gmail.com',
      password: passwordHash,
      role: UserRole.customer,
    },
  });

  const user4 = await prisma.user.create({
    data: {
      name: 'Davi Castro',
      email: 'davicastro@gmail.com',
      password: passwordHash,
      role: UserRole.customer,
    },
  });

  console.log('Created 4 users.');

  // 2. Criar 12 Itens (Entregas) e 3. Logs
  const customers = [user3, user4];
  
  // Opções de status para variar nas entregas
  const statusOptions: DeliveryStatus[] = [
    DeliveryStatus.processing,
    DeliveryStatus.shipped,
    DeliveryStatus.delivered,
    DeliveryStatus.canceled
  ];

  for (let i = 1; i <= 12; i++) {
    // Alternar entre os clientes
    const customer = customers[i % customers.length];
    const status = statusOptions[i % statusOptions.length];

    // Criar a entrega
    const delivery = await prisma.delivery.create({
      data: {
        userId: customer.id,
        description: `Pacote de Eletrônicos #${i} - Edição Limitada`,
        status: status,
      }
    });

    // Criar logs baseado no status
    await prisma.deliveryLog.create({
      data: {
        deliveryId: delivery.id,
        description: 'Entrega registrada no sistema.',
      }
    });

    if (status === DeliveryStatus.shipped || status === DeliveryStatus.delivered) {
      await prisma.deliveryLog.create({
        data: {
          deliveryId: delivery.id,
          description: 'Entrega foi enviada para a transportadora e está em rota.',
        }
      });
    }

    if (status === DeliveryStatus.delivered) {
      await prisma.deliveryLog.create({
        data: {
          deliveryId: delivery.id,
          description: 'Entrega concluída com sucesso.',
        }
      });
    }

    if (status === DeliveryStatus.canceled) {
      await prisma.deliveryLog.create({
        data: {
          deliveryId: delivery.id,
          description: 'Entrega foi cancelada pelo sistema.',
        }
      });
    }
  }

  console.log('Created 12 deliveries with their respective logs.');
  console.log('Seeding finished successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
