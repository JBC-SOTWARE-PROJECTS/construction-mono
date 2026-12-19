import React, { useState, useEffect } from "react";
import { ProCard, ProFormGroup } from "@ant-design/pro-components";
import { Input, Button, App, Alert } from "antd";
import { PlusCircleOutlined } from "@ant-design/icons";
import { useDialog } from "@/hooks";
import { AssetRepairMaintenanceItems, Item, RepairMaintenanceItemType } from "@/graphql/gql/graphql";
import AssetRepairMaintenanceItemTable from "@/components/inventory/assets/masterfile/assetRepairMaintenanceItem";
import ItemSelector from "@/components/inventory/itemSelector";
import _ from "lodash";
import useGetAssetRepairMaintenanceItem from "@/hooks/asset/useGetAssetRepairMaintenanceItem";
import { UPSERT_MP_REPAIR_MAINTENANCE_ITEM_RECORD } from "@/graphql/assets/queries";
import { useMutation } from "@apollo/client";
import ConfirmationPasswordHook from "@/hooks/promptPassword";
import UpsertRepairMaintenenceServiceModal from "@/components/inventory/assets/dialogs/upsertRepairMaintenenceServiceModal";

type RepairMaintenanceItemRow = AssetRepairMaintenanceItems & {
  sourceOfficeId?: string | null;
};

type SelectedInventoryItem = {
  item: Item;
  office?: {
    id?: string | null;
  };
};

type Props = {
  rmId: string | null;
};
const { Search } = Input;

export interface IPMState {
  filter: string;
  rmId: string | null;
  page: number;
  size: number;
}

const initialState: IPMState = {
  rmId: null,
  filter: "",
  page: 0,
  size: 10,
};

export default function AssetRepairMaintenanceItemsComponent({ rmId }: Props) {
  const [showPasswordConfirmation] = ConfirmationPasswordHook();
  const showItems = useDialog(ItemSelector);
  const showUpsertService = useDialog(UpsertRepairMaintenenceServiceModal);
  const [state, setState] = useState(initialState);
  const [isUpdating, setIsUpdating] = useState(false);
  const [itemList, setItemList] = useState<RepairMaintenanceItemRow[]>([]);
  const [saveError, setSaveError] = useState<string | null>(null);
  const { message } = App.useApp();

  const [data, loading, refetch, listError] = useGetAssetRepairMaintenanceItem({
    variables: {
      ...state,
      rmId: rmId,
    },
    fetchPolicy: "network-only",
  });

  useEffect(() => {
    if (data && !isUpdating) {
      setItemList(data.content ?? []);
    }
  }, [data, isUpdating]);

  const [upsert, { loading: upsertLoading }] = useMutation(
    UPSERT_MP_REPAIR_MAINTENANCE_ITEM_RECORD,
    {
      ignoreResults: false,
      errorPolicy: "none",
      onCompleted: (result) => {
        if (!result?.upsertMPAssetRepairMaintenanceItem?.id) {
          setSaveError("No repair item was saved.");
          setItemList(data?.content ?? []);
          setIsUpdating(false);
          return;
        }
        setSaveError(null);
        setIsUpdating(false);
        refetch();
        message.success("Items successfully saved");
      },
      onError: (error) => {
        setSaveError(error.message);
        // The batch save is transactional: on failure none of the selected rows were saved.
        setItemList(data?.content ?? []);
        setIsUpdating(false);
        message.error(error.message);
      },
    }
  );

  const onOpenItemSelector = () => {
    showItems(
      { defaultSelected: [], defaultKey: [], isSingleSelection: false },
      (newItems: SelectedInventoryItem[]) => {
        if (!_.isEmpty(newItems) && newItems.length > 0) {
          setSaveError(null);
          setItemList((current) => {
            const additions = newItems.filter((n) =>
              !current.some((item) => item.item?.id === n.item.id)
            ).map((n) => ({
                id: null,
                quantity: 1,
                item: n?.item,
                itemType: RepairMaintenanceItemType.Material,
                basePrice: null,
                sourceOfficeId: n.office?.id,
              } as RepairMaintenanceItemRow));
            return [...current, ...additions];
          });

          setIsUpdating(true);
        }
      }
    );
  };

  const onUpsertService = () => {
    showUpsertService({ rmId }, () => {
      refetch();
    });
  };

  const onSave = () => {
    if (!rmId || itemList.length === 0) {
      setSaveError("Add an item before saving.");
      return;
    }
    setSaveError(null);
    var payload: any = [];

    itemList.map((item) => {
      payload.push({
        id: item.id,
        quantity: item.quantity,
        item: item.item?.id,
        basePrice: item.basePrice,
        itemType: item?.itemType,
        description: item?.description,
        assetRepairMaintenance: rmId,
        office: item.sourceOfficeId,
      });
    });

    showPasswordConfirmation(() => {
      upsert({
        variables: {
          items: payload,
        },
      });
    });
  };

  return (
    <>
      <ProCard
        title={`All Used Items`}
        headStyle={{
          flexWrap: "wrap",
        }}
        bordered
        headerBordered
        extra={
          <ProFormGroup>
            <Search
              size="middle"
              placeholder="Search here.."
              onSearch={(e) => setState((prev) => ({ ...prev, filter: e }))}
              className="w-full"
            />
            <Button
              type="primary"
              icon={<PlusCircleOutlined />}
              onClick={() => onOpenItemSelector()}
            >
              Add Items
            </Button>
            <Button
              type="primary"
              icon={<PlusCircleOutlined />}
              onClick={() => onUpsertService()}
            >
              Add Service
            </Button>
            <Button type="default" onClick={() => setIsUpdating(!isUpdating)}>
              {isUpdating ? "Read Only" : "Update"}
            </Button>
            {isUpdating ? (
              <Button type="primary" loading={upsertLoading} onClick={() => onSave()}>
                Save
              </Button>
            ) : (
              <></>
            )}
          </ProFormGroup>
        }
      >
        {saveError && <Alert type="error" showIcon message="Repair items were not saved" description={saveError} style={{ marginBottom: 16 }} />}
        {listError && <Alert type="error" showIcon message="Unable to load repair items" style={{ marginBottom: 16 }} />}
        <AssetRepairMaintenanceItemTable
          dataSource={itemList}
          setItemList={(list) => setItemList([...list])}
          isUpdating={isUpdating}
          loading={loading as boolean}
          totalElements={0 as number}
          handleOpen={(record) => {}}
          handleView={(record) => {}}
          handleSupplier={(record) => {}}
          changePage={(page) => {
            //setState((prev) => ({ ...prev, page: page }));
          }}
        />
      </ProCard>
    </>
  );
}
