# Distress Studio • DTF
Upload the six web files and this README directly to the root of main. Keep your existing .nojekyll. No build step. For offline use open index.html in a current desktop browser.

Use the header style menu to try Press, Graphite or Paper. In Distress, use Add to gang sheet under Export settings, or use Gang Sheets to import multiple PNGs. Each addition from the editor captures its current effect at source resolution. The editor starts with a sample.

Sheet sizes use the entire PNG including transparent padding. Files with no usable resolution metadata default to 300 PPI. Check width and height, then enter quantity. Dimensions round to 1/300 inch. Rows are arranged automatically and may leave unused space. Automatic rotation can override manual orientation. Zero minimum length fits the prints. No artwork is saved when you close or reload.

PDF uses 300 DPI RGB artwork with an optional named Spot_1 separation, overprinted for independent ink control. Set the white ink mapping and print sequence in your RIP. Check output at 100% without scale-to-fit. Verify your RIP does not also generate a second white plate or mirror a second time. Desktop PDF viewers may simulate spot colors differently. Always proof separations in your RIP. Match alpha follows transparency. Solid uses full coverage for every nonzero alpha pixel before the coverage percentage. Choke erodes white only, in pixels. The web preview is downsampled, so fine choke can be invisible. Start with a small test.

PDF splits after at most 200 inches per page between rows. Single rows too tall for a page must be resized or exported as PNG. PNG is continuous, transparent and color only. Device memory, browser canvas limits and RIP limits still apply to large jobs. Use smaller batches if necessary. No color-profile conversion or printer calibration is included.

## Photoshop proof
Enable Include Spot_1 in PDF and click Photoshop proof. Open the PSD (PSB above 100 inches) and select Spot_1 alone under Window > Channels. Black means full white ink. The RGB proof is flattened on white. Send the original PDF to the RIP. Check its separations in Acrobat Pro before printing.
