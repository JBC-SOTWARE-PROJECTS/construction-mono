package com.backend.gbp.domain.inventory

import io.leangen.graphql.annotations.GraphQLQuery

class ProjectGasolineBalance {
    @GraphQLQuery
    UUID projectId

    @GraphQLQuery
    String projectCode

    @GraphQLQuery
    String projectName

    @GraphQLQuery
    String locationName

    @GraphQLQuery
    Boolean sharedLocation

    @GraphQLQuery
    String balance

    @GraphQLQuery
    String unit
}
