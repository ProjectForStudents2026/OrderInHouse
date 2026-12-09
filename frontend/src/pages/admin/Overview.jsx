import { SimpleGrid, Stack, Text, Title } from '@mantine/core'
import { useApp } from '../../context/AppContext.jsx'
import { money } from '../../lib/utils.js'
import { treasury } from '../../lib/db.js'
import Stat from '../../components/Stat.jsx'
import HouseCard from '../../components/HouseCard.jsx'

/* Обзор по всем домам (A6) */
export default function Overview({ onOpenHouse }) {
  const { db } = useApp()

  const totalTreasury = db.houses.reduce((s, h) => s + treasury(db, h.id), 0)
  const emergency = db.tickets.filter(
    t => t.type === 'emergency' && t.status !== 'Завершено' && t.status !== 'Отклонено'
  ).length

  return (
    <Stack gap="lg">
      <Stack gap={2}>
        <Title order={2}>Обзор</Title>
        <Text size="sm" c="dimmed">Все дома под управлением компании</Text>
      </Stack>

      <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
        <Stat
          label="В казнах домов"
          value={money(totalTreasury)}
          color="teal"
          hint="Деньги каждого дома учитываются отдельно"
        />
        <Stat
          label="Экстренные заявки"
          value={emergency}
          color={emergency ? 'red' : undefined}
          hint="Открытые аварийные заявки по всем домам"
        />
      </SimpleGrid>

      <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
        {db.houses.map(h => (
          <HouseCard key={h.id} house={h} onOpen={() => onOpenHouse(h.id)} />
        ))}
      </SimpleGrid>
    </Stack>
  )
}
