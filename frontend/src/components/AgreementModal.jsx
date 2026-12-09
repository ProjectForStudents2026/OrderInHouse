import { Modal, Button, Stack, Text, ScrollArea } from '@mantine/core'

export const AGREEMENT_TEXT = `Пользовательское соглашение «Ясный Дом»

1. Сервис предоставляет жильцам доступ к информации о доходах и расходах своего дома.
2. Персональные данные обрабатываются в соответствии с ФЗ-152.
3. Данные одного дома не доступны жильцам других домов.
4. Суммы взносов других квартир жильцам не раскрываются.
5. Управляющая компания раскрывает структуру расходов и фиксированную маржу.`

export default function AgreementModal({ opened, onClose }) {
  return (
    <Modal opened={opened} onClose={onClose} title="Пользовательское соглашение" centered size="lg">
      <ScrollArea.Autosize mah={360}>
        <Text style={{ whiteSpace: 'pre-line' }} size="sm">{AGREEMENT_TEXT}</Text>
      </ScrollArea.Autosize>
      <Stack mt="lg">
        <Button onClick={onClose}>Понятно</Button>
      </Stack>
    </Modal>
  )
}
