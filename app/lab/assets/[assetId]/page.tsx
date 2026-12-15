import EquipmentInventory from '../../inventory-view'

export default async function EquipmentPage({ params }: { params: Promise<{ assetId: string }> }) {
  const { assetId } = await params
  return <EquipmentInventory assetCode={assetId.toUpperCase()} />
}
