import fs from 'node:fs';
import path from 'node:path';

const rawScenarios = [
  // Ch. 1: Morning & Hostel (1-10)
  { id: 'lvl-01-ironing', title: 'Ironing before college', theme: 'apartment', sub: 'Your lecture starts in 20 minutes. Did you unplug the iron?', obs: 11, dep: 50, q: 3, clutter: 'low', objs: [
    ['iron_plug', 'Iron Power Plug', true, 'Unplugged from socket', 'Still plugged in & hot'],
    ['clothes_iron', 'Clothes Iron', true, 'Resting upright · Off', 'Face-down on board · Glowing'],
    ['collar_switch', 'Wall Switch', true, 'Switched OFF · Dark', 'Switched ON · Red LED'],
    ['room_fan', 'Ceiling Fan', false, 'Speed dial at 0', 'Spinning on full'],
  ]},
  { id: 'lvl-02-bathroom-rush', title: 'Rushing out of the bathroom', theme: 'apartment', sub: 'Towel in hand, late already. Everything off in there?', obs: 10, dep: 48, q: 3, clutter: 'low', objs: [
    ['geyser_switch', 'Geyser Switch', true, 'Switched OFF', 'Red heater light ON'],
    ['tap_faucet', 'Washbasin Tap', false, 'Handle shut · Dry', 'Dripping steadily'],
    ['exhaust_fan', 'Exhaust Fan', false, 'Blades still · Off', 'Humming loudly'],
    ['shower_curtain', 'Floor Drain Mat', false, 'Clear & dry', 'Soaked & blocking drain'],
  ]},
  { id: 'lvl-03-breakfast', title: 'Making breakfast', theme: 'apartment', sub: 'Toast packed, heading out. Check the stove before you bolt.', obs: 10, dep: 48, q: 4, clutter: 'low', objs: [
    ['gas_stove', 'Gas Stove Burner', true, 'Knob upright · Off', 'Flame active · Left'],
    ['toaster_lever', 'Toaster Lever', true, 'Popped up · Cold', 'Held down · Glowing coil'],
    ['milk_pan', 'Milk Saucepan', false, 'Off burner · Lid on', 'Still on hot grate'],
    ['fridge_door', 'Fridge Door', false, 'Sealed flush', 'Cracked ajar · Cold mist'],
  ]},
  { id: 'lvl-04-packing-bag', title: 'Packing your bag', theme: 'apartment', sub: 'Running to catch your friend. Did everything make it inside?', obs: 10, dep: 46, q: 4, clutter: 'low', objs: [
    ['laptop_charger', 'Laptop Charger', true, 'Packed in side pouch', 'Left plugged on bed'],
    ['id_card', 'College ID Card', true, 'Clipped to front zip', 'Lying on desk edge'],
    ['water_bottle', 'Water Bottle', false, 'Cap tight · Upright', 'Loose cap · Tipped'],
    ['bag_zip', 'Main Backpack Zip', false, 'Fully zipped shut', 'Wide open gap'],
  ]},
  { id: 'lvl-05-leaving-home', title: 'Leaving home', theme: 'apartment', sub: 'Elevator doors closing. Did you double-lock the front door?', obs: 10, dep: 46, q: 4, clutter: 'medium', objs: [
    ['front_deadbolt', 'Entry Deadbolt', true, 'Horizontal · Locked', 'Angled · Unlocked'],
    ['gas_cylinder', 'Cylinder Regulator', true, 'Lever OFF', 'Lever open'],
    ['kitchen_window', 'Balcony Window', false, 'Latched shut', 'Tilted open'],
    ['porch_light', 'Hallway Light', false, 'Switched OFF', 'Left burning'],
  ]},
  { id: 'lvl-06-shared-bathroom', title: 'Using the shared bathroom', theme: 'apartment', sub: 'Next roommate is knocking. Did you leave anything behind?', obs: 9, dep: 45, q: 4, clutter: 'medium', objs: [
    ['phone_shelf', 'Phone on Shelf', true, 'Back in your pocket', 'Left on wet shelf'],
    ['geyser_switch', 'Shared Geyser', true, 'Turned OFF', 'Left heating ON'],
    ['door_latch', 'Door Latch', false, 'Unlatched smoothly', 'Jammed halfway'],
    ['soap_box', 'Soap & Towel', false, 'Carried back out', 'Left on hook'],
  ]},
  { id: 'lvl-07-study-desk', title: 'Leaving the study desk', theme: 'apartment', sub: 'Notes closed. Check your cables and lamps before heading out.', obs: 9, dep: 45, q: 4, clutter: 'medium', objs: [
    ['power_strip', 'Extension Strip', true, 'Master switch OFF', 'Overloaded · Red LED ON'],
    ['desk_lamp', 'Study Lamp', false, 'Switched OFF', 'Shining hot on notes'],
    ['earbuds_case', 'Earbuds Case', true, 'Tucked in pocket', 'Hidden under notebook'],
    ['usb_drive', 'Assignment Pen Drive', true, 'In bag pocket', 'Still in laptop port'],
  ]},
  { id: 'lvl-08-laundry', title: 'Doing laundry', theme: 'apartment', sub: 'Machine cycle done. Ready to step away?', obs: 9, dep: 44, q: 4, clutter: 'medium', objs: [
    ['washer_valve', 'Inlet Water Tap', false, 'Shut off cleanly', 'Pressurized & dripping'],
    ['washer_power', 'Washer Socket', true, 'Switched OFF', 'Blinking ON'],
    ['detergent_cap', 'Detergent Lid', false, 'Screwed tight', 'Left open near edge'],
    ['spin_lid', 'Machine Door', false, 'Propped dry safely', 'Latched wet & sealed'],
  ]},
  { id: 'lvl-09-filling-water', title: 'Filling water before it stops', theme: 'apartment', sub: 'Morning supply is almost over. Did the bucket overflow?', obs: 9, dep: 44, q: 4, clutter: 'medium', objs: [
    ['motor_switch', 'Water Pump Motor', true, 'Switched OFF', 'Humming dry ON'],
    ['bucket_tap', 'Main Bucket Tap', false, 'Shut tight', 'Overflowing puddle'],
    ['filter_knob', 'Drinking Filter', false, 'Closed & level', 'Trickling onto floor'],
    ['drum_lid', 'Storage Drum Lid', false, 'Covered cleanly', 'Left open wide'],
  ]},
  { id: 'lvl-10-hostel-room', title: 'Locking the hostel room', theme: 'apartment', sub: 'Warden round in 5 minutes. Every switch off and latched?', obs: 9, dep: 44, q: 4, clutter: 'medium', objs: [
    ['padlock_hasp', 'Main Padlock', true, 'Snapped & tug-tested', 'Hanging unlatched'],
    ['kettle_plug', 'Electric Kettle', true, 'Unplugged · Empty', 'Plugged in & boiling'],
    ['window_grill', 'Window Bolt', false, 'Slide bolt engaged', 'Unbolted & ajar'],
    ['cupboard_lock', 'Almirah Lock', true, 'Key turned locked', 'Key still in keyhole'],
  ]},

  // Ch. 2: Commute & Campus (11-20)
  { id: 'lvl-11-start-scooter', title: 'Starting the scooter', theme: 'street_glare', sub: 'Kickstand up, helmet strapped. Wait—did you check everything?', obs: 9, dep: 44, q: 4, clutter: 'low', objs: [
    ['side_stand', 'Side Stand', true, 'Fully retracted up', 'Still dragging down'],
    ['helmet_buckle', 'Helmet Strap', true, 'Clicked securely', 'Flapping unbuckled'],
    ['seat_lock', 'Under-seat Latch', false, 'Pressed shut', 'Popped ajar'],
    ['indicator_blink', 'Turn Indicator', false, 'Canceled OFF', 'Blinking left'],
  ]},
  { id: 'lvl-12-petrol-stop', title: 'Stopping for petrol', theme: 'street_glare', sub: 'Pump attendant waved you through. Ready to pull away?', obs: 9, dep: 44, q: 4, clutter: 'medium', objs: [
    ['fuel_cap', 'Fuel Tank Cap', true, 'Twisted shut · Locked', 'Hanging open'],
    ['wallet_zip', 'Wallet / Cash', true, 'Back in zipped pocket', 'Resting on seat edge'],
    ['receipt_slip', 'UPI Receipt Check', false, 'Payment confirmed', 'Pending screen open'],
    ['seat_lock', 'Seat Compartment', false, 'Clicked locked', 'Unlatched gap'],
  ]},
  { id: 'lvl-13-parking-scooter', title: 'Parking the scooter', theme: 'street_glare', sub: 'Walking into the crowd. Did you actually pull the key out?', obs: 9, dep: 42, q: 4, clutter: 'medium', objs: [
    ['ignition_key', 'Ignition Key', true, 'Removed & in pocket', 'Left in ignition'],
    ['handle_lock', 'Steering Handle Lock', true, 'Locked full-left', 'Unlocked straight'],
    ['headlight_sw', 'Parking Headlight', false, 'Switched OFF', 'Draining battery ON'],
    ['helmet_chain', 'Helmet Hook Lock', false, 'Locked inside seat', 'Hanging loose'],
  ]},
  { id: 'lvl-14-bus-stop', title: 'Waiting at the bus stop', theme: 'street_glare', sub: 'Your bus just arrived. Grabbed all your stuff from the bench?', obs: 9, dep: 42, q: 4, clutter: 'medium', objs: [
    ['pass_card', 'Bus Pass / Ticket', true, 'In hand ready', 'Still in back pouch'],
    ['umbrella_hook', 'Folded Umbrella', false, 'Tucked in bag', 'Left under bench'],
    ['backpack_zip', 'Side Zip Pocket', false, 'Zipped tight', 'Phone peeking out'],
    ['route_board', 'Bus Route Number', false, 'Correct #42 confirmed', 'Wrong express route'],
  ]},
  { id: 'lvl-15-getting-off-train', title: 'Getting off the train', theme: 'street_glare', sub: 'Doors chiming shut! Check your seat and overhead rack fast.', obs: 8, dep: 40, q: 4, clutter: 'high', objs: [
    ['overhead_bag', 'Overhead Duffel', true, 'In your hand', 'Left on top rack'],
    ['phone_charge', 'Seat Socket Charger', true, 'Unplugged & coiled', 'Still in wall port'],
    ['ticket_stub', 'Return Ticket', false, 'In shirt pocket', 'Under seat cushion'],
    ['earphone_case', 'Wireless Earbuds', false, 'Zipped in pocket', 'Resting on tray'],
  ]},
  { id: 'lvl-16-leaving-classroom', title: 'Leaving the classroom', theme: 'apartment', sub: 'Bell rang and everyone rushed out. Glance back at your bench.', obs: 9, dep: 44, q: 4, clutter: 'medium', objs: [
    ['projector_sw', 'Projector Power', true, 'Shut down · Dark', 'Blue fan glowing ON'],
    ['id_lanyard', 'Student ID Lanyard', true, 'Around neck', 'Left on podium'],
    ['notebook_stack', 'Lab Manual', false, 'Inside backpack', 'Flat on desk row'],
    ['ac_remote', 'AC Power Switch', false, 'Switched OFF', 'Beeping 18°C ON'],
  ]},
  { id: 'lvl-17-computer-lab', title: 'Leaving the computer lab', theme: 'cafe', sub: 'Lab assistant locking up. Did you sign out and take your drive?', obs: 8, dep: 42, q: 5, clutter: 'high', objs: [
    ['account_logout', 'PC Account Logout', true, 'Signed out cleanly', 'Email still open'],
    ['usb_drive', 'Code USB Drive', true, 'Packed in pouch', 'Sticking out of tower'],
    ['monitor_pwr', 'Monitor & UPS', false, 'Powered down', 'Amber standby ON'],
    ['chair_tuck', 'Lab Chair & Mouse', false, 'Neatly tucked', 'Blocking aisle'],
    ['lab_sheet', 'Attendance Sign-off', false, 'Initials recorded', 'Blank row'],
  ]},
  { id: 'lvl-18-science-exp', title: 'Finishing a science experiment', theme: 'cafe', sub: 'Coats off, goggles hung. Every gas valve and burner sealed?', obs: 8, dep: 42, q: 5, clutter: 'high', objs: [
    ['bunsen_valve', 'Bunsen Gas Valve', true, 'Closed perpendicular', 'Hissing pilot flame'],
    ['chemical_cap', 'Acid Reagent Bottle', true, 'Screw cap sealed', 'Open uncapped rim'],
    ['fume_hood', 'Fume Hood Sash', false, 'Lowered to safe line', 'Raised wide open'],
    ['power_supply', 'DC Power Supply', true, 'Voltage dial 0 · Off', 'Red output active'],
    ['logbook_pen', 'Observation Log', false, 'Stamped & packed', 'Left on wet bench'],
  ]},
  { id: 'lvl-19-library-books', title: 'Returning library books', theme: 'apartment', sub: 'Stepping past the sensor gate. Did every book get scanned?', obs: 9, dep: 42, q: 4, clutter: 'medium', objs: [
    ['scan_receipt', 'Return Receipt', true, 'All 3 cleared', '1 book still due'],
    ['library_card', 'Borrower Card', true, 'Back in wallet', 'On counter tray'],
    ['bookmark_note', 'Hidden Notes / ID', false, 'Checked empty pages', 'Slip left inside book'],
    ['bag_gate', 'Bag Check Token', false, 'Collected back', 'Still on rack hook'],
  ]},
  { id: 'lvl-20-exam-hall', title: 'Walking out of the exam hall', theme: 'apartment', sub: 'Final whistle blew. Breathe—check your roll number and hall ticket.', obs: 8, dep: 40, q: 4, clutter: 'medium', objs: [
    ['roll_number', 'Roll Number Box', true, 'Filled & verified', 'Left blank'],
    ['hall_ticket', 'Hall Ticket Sheet', true, 'Tucked safely', 'Left under desk'],
    ['answer_tie', 'Extra Sheet Thread', false, 'Knotted firmly', 'Loose dangling sheet'],
    ['pouch_calc', 'Calculator & Pens', false, 'Packed in pouch', 'Scattered on bench'],
  ]},

  // Ch. 3: Hangouts & Hobbies (21-30)
  { id: 'lvl-21-canteen', title: 'Eating at the canteen', theme: 'cafe', sub: 'Friends already at the stairs. Check your table before moving!', obs: 9, dep: 42, q: 4, clutter: 'medium', objs: [
    ['phone_table', 'Phone on Table', true, 'In your hand', 'Face-down by ketchup'],
    ['upi_paid', 'Counter Payment', true, 'Green tick confirmed', 'Failed retry screen'],
    ['tray_return', 'Lunch Tray', false, 'Returned to bin', 'Abandoned on bench'],
    ['glasses_case', 'Sunglasses', false, 'On shirt collar', 'Next to water jug'],
  ]},
  { id: 'lvl-22-atm', title: 'Withdrawing cash at an ATM', theme: 'street_glare', sub: 'Machine beeped loudly. Did you pull your card AND cash?', obs: 8, dep: 38, q: 4, clutter: 'medium', objs: [
    ['atm_card', 'Debit Card Slot', true, 'Card back in wallet', 'Sticking out of slot'],
    ['cash_tray', 'Cash Dispenser', true, 'Bills pocketed safely', 'Notes sitting in tray'],
    ['screen_cancel', 'Session Timeout', false, 'Welcome screen back', 'PIN menu still active'],
    ['pin_receipt', 'Printed Receipt', false, 'Torn & pocketed', 'Left hanging out'],
  ]},
  { id: 'lvl-23-leaving-cafe', title: 'Leaving a café', theme: 'cafe', sub: 'Evening rain starting outside. Wait—is the register or cup left?', obs: 8, dep: 42, q: 5, clutter: 'high', objs: [
    ['espresso_steam', 'Espresso Steam Wand', true, 'Valve closed · Quiet', 'Hissing steam active'],
    ['cash_register', 'Cash Register Drawer', true, 'Drawer shut & locked', 'Popped open · Bills out'],
    ['patio_heater', 'Standing Patio Heater', true, 'Dark cold hood', 'Glowing amber heat'],
    ['pastry_case', 'Glass Pastry Case', false, 'Sliding door sealed', 'Panel slid ajar'],
    ['back_door', 'Alley Exit Door', true, 'Latched · Green lock', 'Cracked ajar · Light shaft'],
  ]},
  { id: 'lvl-24-printouts', title: 'Collecting printouts', theme: 'cafe', sub: 'Shopkeeper handed a stack. Did you log out of the print PC?', obs: 9, dep: 42, q: 4, clutter: 'medium', objs: [
    ['email_signout', 'Print Shop PC', true, 'Signed out · Closed', 'Inbox still logged in'],
    ['page_count', 'Printed Page Stack', true, 'All pages collated', 'Missing last page'],
    ['pen_drive', 'USB Stick', true, 'Pulled out safely', 'Left in front slot'],
    ['staple_folder', 'Clear Folder', false, 'Tucked in bag', 'Left on glass counter'],
  ]},
  { id: 'lvl-25-sports-ground', title: 'Leaving the sports ground', theme: 'street_glare', sub: 'Floodlights dimming. Grabbed your gear from the dugout?', obs: 9, dep: 44, q: 4, clutter: 'medium', objs: [
    ['jersey_kit', 'Spare Kit Bag', true, 'Over shoulder', 'Under dugout bench'],
    ['watch_strap', 'Sports Watch', false, 'On wrist secured', 'Hanging on goalpost'],
    ['bottle_rack', 'Water Flask', false, 'Packed in side mesh', 'Rolling by sideline'],
    ['scooter_key', 'Scooter Key Pouch', true, 'Zipped in shorts', 'Sitting on bench'],
  ]},
  { id: 'lvl-26-gym-locker', title: 'Closing the gym locker', theme: 'apartment', sub: 'Post-workout haze. Did the padlock actually click shut?', obs: 9, dep: 42, q: 4, clutter: 'medium', objs: [
    ['locker_padlock', 'Locker Padlock', true, 'Dial scrambled · Shut', 'Loop unlatched open'],
    ['locker_phone', 'Phone & Earbuds', true, 'Both in pocket', 'One bud on shelf'],
    ['wrist_straps', 'Gym Gloves / Belt', false, 'Stuffed inside bag', 'Left hanging on peg'],
    ['towel_damp', 'Bench Towel', false, 'In laundry sack', 'Draped over bench'],
  ]},
  { id: 'lvl-27-swimming-pool', title: 'Leaving the swimming pool', theme: 'street_glare', sub: 'Chlorine smell fading. Check your locker, goggles, and card.', obs: 9, dep: 42, q: 4, clutter: 'medium', objs: [
    ['goggles_cap', 'Goggles & Swim Cap', false, 'Tucked in dry bag', 'On poolside tile'],
    ['locker_keyband', 'Locker Wristband', true, 'Returned / on wrist', 'Left on shower hook'],
    ['dry_wallet', 'Waterproof Pouch', true, 'Sealed & zipped', 'Left unzipped damp'],
    ['flip_flops', 'Pool Sandals', false, 'Both packed neatly', 'Single sandal left'],
  ]},
  { id: 'lvl-28-music-practice', title: 'Finishing music practice', theme: 'cafe', sub: 'Studio timer ended. Power down the amp before unplugging!', obs: 8, dep: 42, q: 4, clutter: 'medium', objs: [
    ['amp_standby', 'Guitar Amp Power', true, 'Switched OFF · Dark', 'Amber standby glowing'],
    ['pedal_power', 'Pedalboard Adapter', false, 'Unplugged cleanly', 'Humming powered ON'],
    ['case_latches', 'Instrument Case', true, 'All 3 latches snapped', 'Middle latch flipped'],
    ['cable_coil', 'Audio Patch Cable', false, 'Coiled in gig bag', 'Tangled on floor'],
  ]},
  { id: 'lvl-29-painting-cleanup', title: 'Cleaning up after painting', theme: 'apartment', sub: 'Canvas looks great. Caps sealed and brushes soaking?', obs: 9, dep: 44, q: 4, clutter: 'medium', objs: [
    ['turpentine_lid', 'Solvent Bottle', true, 'Cap sealed airtight', 'Open fumes rising'],
    ['paint_tubes', 'Oil / Acrylic Tubes', false, 'Caps screwed tight', 'Uncapped drying out'],
    ['brush_jar', 'Wash Water Jar', false, 'Clean & level', 'Tipping at table edge'],
    ['rag_bin', 'Oily Cloth Rag', true, 'In metal lid bin', 'Piled near lamp'],
  ]},
  { id: 'lvl-30-photo-walk', title: 'Wrapping up a photo walk', theme: 'street_glare', sub: 'Golden hour ended. Check lens cap, SD card, and strap.', obs: 9, dep: 42, q: 4, clutter: 'medium', objs: [
    ['sd_card', 'Camera SD Card', true, 'Clicked inside body', 'Left in card reader'],
    ['lens_cap', 'Front Lens Cap', false, 'Snapped firmly on', 'Glass exposed bare'],
    ['camera_pwr', 'Camera Power Switch', false, 'Switched OFF', 'LCD glowing drain'],
    ['tripod_plate', 'Quick-Release Plate', true, 'In zipped pocket', 'On stone railing'],
  ]},

  // Ch. 4: Office & Errands (31-40)
  { id: 'lvl-31-office-desk', title: 'Stepping away from your office desk', theme: 'cafe', sub: 'Manager called you over. Did you lock your screen first?', obs: 8, dep: 42, q: 4, clutter: 'medium', objs: [
    ['screen_lock', 'Laptop Screen Lock', true, 'Locked (Win+L)', 'Confidential doc open'],
    ['badge_card', 'Access ID Badge', true, 'Clipped on lanyard', 'Flat on mousepad'],
    ['desk_drawer', 'Petty Cash Drawer', false, 'Key turned locked', 'Popped ajar slightly'],
    ['coffee_mug', 'Hot Coffee Cup', false, 'On coaster away', 'Teetering near keyboard'],
  ]},
  { id: 'lvl-32-meeting-room', title: 'Leaving the meeting room', theme: 'apartment', sub: 'Next team walking in. Whiteboard wiped and HDMI free?', obs: 8, dep: 40, q: 4, clutter: 'medium', objs: [
    ['hdmi_dongle', 'HDMI / USB Dongle', true, 'Packed in sleeve', 'Dangling on table'],
    ['board_wiped', 'Client Whiteboard', true, 'Erased clean', 'Private numbers left'],
    ['call_muted', 'Conference Mic', false, 'Call ended cleanly', 'Live green mic ring'],
    ['room_ac', 'AC & Lights', false, 'Switched OFF', 'Blasting empty room'],
  ]},
  { id: 'lvl-33-pantry-break', title: 'Taking a pantry break', theme: 'cafe', sub: 'Stand-up starts in 2 minutes. Did you leave the microwave running?', obs: 8, dep: 40, q: 4, clutter: 'medium', objs: [
    ['micro_timer', 'Microwave Timer', true, 'Reset 00:00 · Cold', 'Running 2 min empty'],
    ['kettle_base', 'Hot Water Kettle', true, 'Switched OFF · Docked', 'Steaming switch down'],
    ['badge_counter', 'Office Badge', true, 'Back on shirt', 'Beside sugar jar'],
    ['spill_wipe', 'Coffee Counter', false, 'Wiped dry & clean', 'Fresh dark puddle'],
  ]},
  { id: 'lvl-34-server-room', title: 'Locking the server room', theme: 'cafe', sub: 'Production alert quiet. Every rack latched and cooling nominal?', obs: 7, dep: 38, q: 5, clutter: 'high', objs: [
    ['rack_cage', 'Rack 4 Mesh Door', true, 'Key-latched shut', 'Swung open wide'],
    ['crac_cooling', 'Cooling AC Unit', true, 'Green 19°C active', 'Amber fault OFF'],
    ['backup_drive', 'Cold Backup Tray', true, 'Secured inside safe', 'Sitting on top rail'],
    ['bio_door', 'Biometric Entry Door', true, 'Magnetic lock green', 'Door propped by wedge'],
    ['kvm_session', 'Root Console Screen', false, 'Logged out cleanly', 'Live sudo shell open'],
  ]},
  { id: 'lvl-35-going-home-office', title: 'Going home from the office', theme: 'apartment', sub: 'Late evening floor is empty. Shut down everything before the cab.', obs: 8, dep: 42, q: 5, clutter: 'high', objs: [
    ['window_blind', 'Corner Window Latch', false, 'Locked tight', 'Open to night wind'],
    ['laptop_bag', 'Work Laptop', true, 'Inside zipped bag', 'Still docked at desk'],
    ['floor_lights', 'Bay Light Switch', false, 'All OFF', 'Row B still glowing'],
    ['printer_tray', 'Sensitive Printout', true, 'Shredded / packed', 'Sitting on tray'],
    ['charger_brick', 'Phone Charger', false, 'Coiled in pouch', 'Hanging from socket'],
  ]},
  { id: 'lvl-36-groceries', title: 'Paying for groceries', theme: 'street_glare', sub: 'Bags packed at the billing belt. Double-check your basket!', obs: 8, dep: 40, q: 4, clutter: 'medium', objs: [
    ['card_tap', 'Bank Card on Reader', true, 'Back in wallet', 'Flat on POS machine'],
    ['frozen_bag', 'Chilled Milk Bag', false, 'In main tote', 'Left behind divider'],
    ['receipt_bill', 'Printed Bill', false, 'Tucked inside bag', 'Still hanging out'],
    ['change_coins', 'Cash Change', true, 'Pocketed cleanly', 'In coin tray'],
  ]},
  { id: 'lvl-37-courier', title: 'Sending a courier', theme: 'cafe', sub: 'Counter clerk taped the box. Address and seal double-checked?', obs: 8, dep: 40, q: 4, clutter: 'medium', objs: [
    ['pin_code', 'Recipient PIN Code', true, 'Verified digits', 'Swapped last digit'],
    ['tape_seal', 'Box Flap Seal', false, 'H-taped tightly', 'Corner peeling open'],
    ['track_slip', 'Tracking Slip', true, 'Photo saved + slip', 'Dropped on counter'],
    ['fragile_label', 'Fragile Sticker', false, 'Stuck clearly on top', 'Missing sticker'],
  ]},
  { id: 'lvl-38-medicine', title: 'Buying medicine', theme: 'apartment', sub: 'Walking out of the pharmacy. Did you check the expiry & dose?', obs: 8, dep: 40, q: 4, clutter: 'medium', objs: [
    ['expiry_date', 'Expiry Date Check', true, '2028 valid date', 'Expired strip'],
    ['prescription', 'Prescription Paper', true, 'Folded in wallet', 'Left by scanner'],
    ['dose_strip', 'Night Dose Strip', false, 'Correct mg strength', 'Wrong variant pack'],
    ['balance_upi', 'Change / Receipt', false, 'Confirmed paid', 'Pending balance'],
  ]},
  { id: 'lvl-39-bank', title: 'Visiting the bank', theme: 'cafe', sub: 'Stepping out through the glass doors. Got your originals back?', obs: 8, dep: 40, q: 4, clutter: 'medium', objs: [
    ['id_original', 'Original ID Card', true, 'Back in folder', 'On teller tray'],
    ['passbook', 'Stamped Passbook', false, 'Inside zip file', 'Left at counter 2'],
    ['checkbook', 'Signed Cheque Slip', true, 'Counterfoil filled', 'Loose unsigned leaf'],
    ['token_pen', 'Desk Pen / Keys', false, 'Keys in pocket', 'Left on fill desk'],
  ]},
  { id: 'lvl-40-parked-car', title: 'Leaving a parked car', theme: 'street_glare', sub: 'Halfway across the mall lot. Did you actually lock all 4 doors?', obs: 8, dep: 40, q: 5, clutter: 'high', objs: [
    ['car_headlights', 'Sedan Headlights', false, 'Dark · Auto OFF', 'Beams blazing ON'],
    ['handbrake_up', 'Parking Handbrake', true, 'Pulled firmly up', 'Flat disengaged'],
    ['rear_window', 'Back Seat Window', true, 'Rolled fully shut', '2-inch open gap'],
    ['key_fob', 'Central Door Lock', true, 'Mirrors folded · Locked', 'Unlocked blinking'],
    ['dash_bag', 'Valuable Bag Inside', false, 'Hidden in trunk', 'Visible on front seat'],
  ]},

  // Ch. 5: Travel & Night (41-50)
  { id: 'lvl-41-packing-trip', title: 'Packing the night before a trip', theme: 'apartment', sub: 'Alarm set for 4:30 AM. Check the essentials one final time.', obs: 8, dep: 42, q: 5, clutter: 'high', objs: [
    ['passport_id', 'Passport & Tickets', true, 'In travel organizer', 'Under bedside book'],
    ['power_bank', 'Charged Power Bank', false, '100% green · Packed', 'Low red on charger'],
    ['travel_adapter', 'Universal Adapter', false, 'Inside side pouch', 'Left in wall socket'],
    ['liquids_zip', 'Toiletry Zip Bag', false, 'Leak-proof sealed', 'Unzipped shampoo'],
    ['med_kit', 'Personal Med Kit', true, 'Packed in carry-on', 'On bathroom ledge'],
  ]},
  { id: 'lvl-42-cab-exit', title: 'Getting out of a cab', theme: 'street_glare', sub: 'Driver pulling into traffic! Quick scan of the back seat.', obs: 7, dep: 36, q: 4, clutter: 'medium', objs: [
    ['back_phone', 'Phone on Seat', true, 'In your coat pocket', 'Black case on seat'],
    ['trunk_bag', 'Boot / Trunk Suitcase', true, 'Rolled beside you', 'Still inside trunk'],
    ['door_shut', 'Rear Cab Door', false, 'Closed securely', 'Bounced half-latched'],
    ['fare_paid', 'Digital Fare Receipt', false, 'Paid green check', 'Driver waiting'],
  ]},
  { id: 'lvl-43-airport-security', title: 'Clearing airport security', theme: 'street_glare', sub: 'Boarding group called soon. Did you clear every plastic tray?', obs: 7, dep: 36, q: 5, clutter: 'high', objs: [
    ['laptop_tray', 'Laptop Tray', true, 'Inside backpack', 'Left on conveyor'],
    ['watch_belt', 'Watch & Belt Tray', false, 'Back on wrist/waist', 'Sitting in gray bin'],
    ['boarding_pass', 'Boarding Pass & ID', true, 'In front jacket', 'At scanner desk'],
    ['carryon_zip', 'Carry-On Main Zip', false, 'Locked & clipped', 'Bulging half-open'],
    ['jacket_pocket', 'Jacket Pocket Check', false, 'Checked empty', 'Powerbank left loose'],
  ]},
  { id: 'lvl-44-hotel-dinner', title: 'Leaving the hotel room for dinner', theme: 'apartment', sub: 'Elevator chime down the hall. Safe locked & keycard on you?', obs: 8, dep: 40, q: 4, clutter: 'medium', objs: [
    ['keycard_grab', 'Room Keycard', true, 'In wallet/pocket', 'Still in wall slot'],
    ['room_safe', 'Digital Safe Door', true, 'Locked · Green LED', 'Ajar with passport'],
    ['balcony_lock', 'Balcony Sliding Door', true, 'Latch flipped down', 'Unlatched curtain'],
    ['ac_card', 'Thermo & Iron', false, 'Unplugged off', 'Heating on desk'],
  ]},
  { id: 'lvl-45-hotel-checkout', title: 'Checking out of the hotel', theme: 'apartment', sub: 'Cab waiting outside lobby. Did you check behind the bed & charger?', obs: 8, dep: 40, q: 5, clutter: 'high', objs: [
    ['bedside_plug', 'Wall Charger Brick', true, 'Packed in pouch', 'Behind nightstand'],
    ['bath_kit', 'Bathroom Vanity', false, 'All toiletries packed', 'Shaver left inside'],
    ['closet_hanger', 'Closet Jacket', true, 'Packed in suitcase', 'Hanging on rail'],
    ['safe_empty', 'Safe Emptied Check', true, 'Confirmed bare empty', 'Cash envelope left'],
    ['room_key_drop', 'Desk Keycard Return', false, 'Handed at reception', 'Still in pocket'],
  ]},
  { id: 'lvl-46-power-cut', title: 'Leaving during a power cut', theme: 'cafe', sub: 'Whole street went dark. Unplug heavy loads before power surges!', obs: 7, dep: 38, q: 5, clutter: 'high', objs: [
    ['geyser_mcb', 'Geyser & AC Breaker', true, 'Tripped safely OFF', 'Left ON for surge'],
    ['candle_flame', 'Emergency Candle', true, 'Snuffed out cold', 'Lit near curtains'],
    ['torch_pack', 'Flashlight / Phone', false, 'Charged & packed', 'Left on dark shelf'],
    ['fridge_sealed', 'Freezer Door Seal', false, 'Closed tight', 'Cracked open warm'],
    ['inverter_sw', 'Inverter Main Switch', false, 'Set to safe mode', 'Overload red beep'],
  ]},
  { id: 'lvl-47-cooking-dinner', title: 'Cooking dinner', theme: 'apartment', sub: 'Plate served in the living room. Double-check the kitchen range!', obs: 8, dep: 40, q: 5, clutter: 'high', objs: [
    ['gas_stove', 'Back Burner Knob', true, 'Upright · Flame OFF', 'Simmer flame ON'],
    ['exhaust_hood', 'Chimney Exhaust', false, 'Switched OFF', 'Roaring high speed'],
    ['oven_dial', 'Oven Temp Dial', true, 'Dial 0 · Dark interior', 'Red coil 200°C ON'],
    ['towel_rack', 'Dish Towel Distance', false, 'Hung on wall hook', 'Draped near stove'],
    ['knife_edge', 'Chef Knife', false, 'Safe in block', 'Hanging off edge'],
  ]},
  { id: 'lvl-48-rainy-night', title: 'Preparing for a rainy night', theme: 'street_glare', sub: 'Thunder rolling closer. Every window shut and plug sheltered?', obs: 8, dep: 40, q: 5, clutter: 'high', objs: [
    ['kitchen_window', 'Side Window Sash', true, 'Locked weather-tight', 'Tilted open · Rain'],
    ['balcony_clothes', 'Drying Rack Clothes', false, 'Brought inside dry', 'Soaking on line'],
    ['outdoor_plug', 'Balcony Extension', true, 'Unplugged indoors', 'Exposed wet socket'],
    ['roof_drain', 'Terrace Drain Grate', false, 'Cleared of leaves', 'Clogged pooling water'],
    ['umbrella_stand', 'Doorway Mat & Umbrella', false, 'Ready by door', 'Missing outside'],
  ]},
  { id: 'lvl-49-guests', title: 'Seeing off guests', theme: 'apartment', sub: 'Tail lights disappearing down the lane. Quiet check inside.', obs: 8, dep: 40, q: 4, clutter: 'medium', objs: [
    ['front_deadbolt', 'Front Entry Deadbolt', true, 'Locked double-turn', 'Left unlatched open'],
    ['gate_latch', 'Main Compound Gate', true, 'Bolted shut', 'Swinging in wind'],
    ['guest_phone', 'Guest Keys / Scarf', false, 'Returned before bye', 'Still on sofa arm'],
    ['warm_kettle', 'Tea Kettle Burner', true, 'Off & cooled', 'Left simmering low'],
  ]},
  { id: 'lvl-50-going-to-bed', title: 'Going to bed', theme: 'cafe', sub: 'Final check of the night. Lock up, kill the glare, sleep peacefully.', obs: 7, dep: 38, q: 6, clutter: 'high', objs: [
    ['front_deadbolt', 'Main Door Deadbolt', true, 'Locked horizontal', 'Unlocked amber'],
    ['gas_stove', 'Kitchen Gas Valve', true, 'Knob upright · OFF', 'Tiny blue flame ON'],
    ['kitchen_window', 'Balcony Latch', true, 'Locked sealed', 'Ajar night breeze'],
    ['alarm_clock', 'Morning Alarm', true, 'Set 7:00 AM ON', 'Switched silent OFF'],
    ['phone_charge', 'Bedside Charger', false, 'Not under pillow', 'Overheating under sheet'],
    ['porch_light', 'Hallway Lights', false, 'Dimmed OFF', 'Bright ceiling glare'],
  ]},
];

const levels = rawScenarios.map((s) => ({
  id: s.id,
  title: s.title,
  subtitle: s.sub,
  observeSeconds: s.obs,
  departureSeconds: s.dep,
  questionCount: s.q,
  clutterLevel: s.clutter,
  visualTheme: s.theme,
  objects: s.objs.map(([id, label, critical, safeLabel, unsafeLabel], idx) => ({
    id,
    label,
    critical,
    safeVisualKey: `${id}_safe`,
    unsafeVisualKey: `${id}_unsafe`,
    safeLabel,
    unsafeLabel,
    promptSafeOrUnsafe: `Was ${label} ${safeLabel.toLowerCase()}, or ${unsafeLabel.toLowerCase()}?`,
    hintText: `Recall the ${label} station: check whether it looked ${safeLabel.toLowerCase()}.`,
    bounds: {
      x: 10 + (idx % 3) * 30,
      y: idx < 3 ? 22 : 52,
      w: 24,
      h: 24,
    },
  })),
  decoys: [
    { id: 'd1', label: 'Clock', x: 50, y: 12 },
    { id: 'd2', label: 'Plant', x: 8, y: 74 },
    { id: 'd3', label: 'Mug', x: 90, y: 76 },
  ],
}));

const outPath = path.resolve('c:/game/src/data/levels.json');
fs.writeFileSync(outPath, JSON.stringify({ version: '2.0.0', levels }, null, 2));
console.log(`Generated ${levels.length} scenarios -> ${outPath}`);
