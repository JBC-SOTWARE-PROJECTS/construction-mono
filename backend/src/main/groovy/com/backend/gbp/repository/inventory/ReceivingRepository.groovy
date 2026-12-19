package com.backend.gbp.repository.inventory

import com.backend.gbp.domain.inventory.ReceivingReport
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param

interface ReceivingRepository extends JpaRepository<ReceivingReport, UUID> {
    @Query('''
        SELECT COALESCE(SUM(report.amount), 0)
        FROM ReceivingReport report
        WHERE report.assets.id = :asset
          AND report.assets.company = :company
          AND report.company = :company
          AND report.isPosted = true
          AND (report.isVoid = false OR report.isVoid IS NULL)
    ''')
    BigDecimal sumPostedAmountByAssetAndCompany(
            @Param("asset") UUID asset,
            @Param("company") UUID company
    )
}
