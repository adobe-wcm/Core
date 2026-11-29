
SELECT * FROM [nt:base] AS c
WHERE (ISDESCENDANTNODE(c, '/content') OR ISDESCENDANTNODE(c, '/conf') OR ISDESCENDANTNODE(c, '/apps'))
AND (c.[sling:resourceType] LIKE '%productVirtualTour%'
  OR c.[sling:resourceSuperType] LIKE '%productVirtualTour%'
  OR c.[embed] LIKE '%productVirtualTour%'
  OR c.[dependencies] LIKE '%productVirtualTour%')


SELECT * FROM [nt:base] AS c
WHERE ISDESCENDANTNODE(c, '/content/cat/en_US')
AND c.[sling:resourceType] LIKE '%productVirtualTour%'
