# Staff workflow
1. Open Admin > Brands & Models > Choose brands for Add Car.
2. Check the desired brands and Save allowed brands. Search only filters the visible checklist; it does not discard hidden selections.
3. Open Add Car. Make contains only the saved brands.
4. Reopen the chooser to edit selections later. Saving no selections blocks new-car entry until at least one brand is selected. Existing cars remain available.

Deploy: apply 20261023010000_vehicle_brand_selection and regenerate Prisma before starting the API. No automatic import or default selection of the full catalogue.
