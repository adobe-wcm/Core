SELECT * FROM [nt:unstructured] AS c
WHERE ISDESCENDANTNODE(c, '/content')
AND c.[sling:resourceType] = 'deg/components/content/product/editable/detail/pim/productVirtualTour/v2'
