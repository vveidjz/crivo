const currency = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
})

export function validPrice(value: string): boolean {
  return (
    /^\d{1,9}([.,]\d{1,2})?$/.test(value) && Number(value.replace(",", ".")) > 0
  )
}

export function price(value: string): string {
  return validPrice(value)
    ? currency.format(Number(value.replace(",", ".")))
    : value || "Sem preço"
}
