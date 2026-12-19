import { gql, useQuery } from "@apollo/client";
import { ProCard } from "@ant-design/pro-components";
import { Alert, Table } from "antd";
import type { ColumnsType } from "antd/es/table";
import moment from "moment";
import { useMemo } from "react";

interface DeliveryItem {
  id: string;
  receiveQty?: number | string | null;
  receiveUnitCost?: number | string | null;
  totalAmount?: number | string | null;
  receiveDiscountCost?: number | string | null;
  inputTax?: number | string | null;
  netAmount?: number | string | null;
  item?: { descLong?: string | null } | null;
  receivingReport?: {
    id: string;
    rrNo?: string | null;
    receiveDate?: string | null;
    receivedRefNo?: string | null;
    amount?: number | string | null;
    supplier?: { supplierFullname?: string | null } | null;
  } | null;
}

interface Delivery {
  id: string;
  rrNo?: string | null;
  receiveDate?: string | null;
  receivedRefNo?: string | null;
  amount?: number | string | null;
  supplier?: string | null;
  items: DeliveryItem[];
}

const GET_POSTED_ASSET_DELIVERY_ITEMS = gql`
  query PostedAssetDeliveryItems($asset: UUID) {
    postedAssetDeliveryItems(asset: $asset) {
      id
      item { descLong }
      receiveQty
      receiveUnitCost
      totalAmount
      receiveDiscountCost
      inputTax
      netAmount
      receivingReport {
        id
        rrNo
        receiveDate
        receivedRefNo
        amount
        supplier { supplierFullname }
      }
    }
  }
`;

const money = (value?: number | string | null) =>
  `₱${Number(value ?? 0).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const itemColumns: ColumnsType<DeliveryItem> = [
  { title: "Item", key: "item", render: (_, row) => row.item?.descLong ?? "—" },
  { title: "Qty", dataIndex: "receiveQty", key: "receiveQty", align: "right" },
  { title: "Unit Cost", key: "receiveUnitCost", align: "right", render: (_, row) => money(row.receiveUnitCost) },
  { title: "Gross", key: "totalAmount", align: "right", render: (_, row) => money(row.totalAmount) },
  { title: "Discount", key: "receiveDiscountCost", align: "right", render: (_, row) => money(row.receiveDiscountCost) },
  { title: "Tax", key: "inputTax", align: "right", render: (_, row) => money(row.inputTax) },
  { title: "Net Amount", key: "netAmount", align: "right", render: (_, row) => money(row.netAmount) },
];

const deliveryColumns: ColumnsType<Delivery> = [
  { title: "Delivery No.", dataIndex: "rrNo", key: "rrNo" },
  { title: "Date", key: "receiveDate", render: (_, row) => row.receiveDate ? moment(row.receiveDate).format("MMM D, YYYY") : "—" },
  { title: "Reference", dataIndex: "receivedRefNo", key: "receivedRefNo" },
  { title: "Supplier", dataIndex: "supplier", key: "supplier" },
  { title: "Items", key: "items", align: "right", render: (_, row) => row.items.length },
  { title: "Delivery Amount", key: "amount", align: "right", render: (_, row) => money(row.amount) },
];

export default function PostedAssetDeliveries({ assetId, filter }: { assetId?: string; filter: string }) {
  const { data, loading, error } = useQuery<{ postedAssetDeliveryItems?: DeliveryItem[] }>(
    GET_POSTED_ASSET_DELIVERY_ITEMS,
    { variables: { asset: assetId }, skip: !assetId, fetchPolicy: "network-only" }
  );

  const deliveries = useMemo(() => {
    const grouped = new Map<string, Delivery>();
    for (const entry of data?.postedAssetDeliveryItems ?? []) {
      const report = entry.receivingReport;
      if (!report) continue;
      if (!grouped.has(report.id)) {
        grouped.set(report.id, {
          id: report.id,
          rrNo: report.rrNo,
          receiveDate: report.receiveDate,
          receivedRefNo: report.receivedRefNo,
          amount: report.amount,
          supplier: report.supplier?.supplierFullname,
          items: [],
        });
      }
      grouped.get(report.id)?.items.push(entry);
    }
    const term = filter.trim().toLowerCase();
    return Array.from(grouped.values()).filter((delivery) =>
      !term || [delivery.rrNo, delivery.receivedRefNo, delivery.supplier,
        ...delivery.items.map((entry) => entry.item?.descLong)]
        .some((value) => value?.toLowerCase().includes(term))
    );
  }, [data, filter]);

  return (
    <ProCard title="Posted Delivery Entries Repairs and Maintenance" bordered headerBordered style={{ marginTop: 16 }}>
      {error && <Alert type="error" showIcon message="Unable to load posted deliveries" />}
      <Table<Delivery>
        rowKey="id"
        size="small"
        loading={loading}
        columns={deliveryColumns}
        dataSource={deliveries}
        pagination={{ pageSize: 10, showSizeChanger: false }}
        expandable={{
          expandedRowRender: (delivery) => (
            <Table<DeliveryItem>
              rowKey="id"
              size="small"
              columns={itemColumns}
              dataSource={delivery.items}
              pagination={false}
              scroll={{ x: 900 }}
            />
          ),
        }}
      />
    </ProCard>
  );
}
