package com.backend.gbp.repository.accounting

import com.backend.gbp.domain.accounting.PettyCashOther
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param

interface PettyCashOtherRepository extends JpaRepository<PettyCashOther, UUID> {

    @Query('''
        SELECT COALESCE(SUM(line.amount), 0)
        FROM PettyCashOther line
        JOIN line.pettyCash voucher
        WHERE line.assets.id = :asset
          AND line.assets.company = :company
          AND voucher.company = :company
          AND voucher.pcvCategory = 'OTHERS'
          AND voucher.posted = true
          AND voucher.status = 'POSTED'
    ''')
    BigDecimal sumPostedAmountByAssetAndCompany(
            @Param("asset") UUID asset,
            @Param("company") UUID company
    )
}
