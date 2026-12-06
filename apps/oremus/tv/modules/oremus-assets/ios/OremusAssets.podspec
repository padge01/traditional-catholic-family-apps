Pod::Spec.new do |s|
  s.name           = 'OremusAssets'
  s.version        = '0.1.0'
  s.summary        = 'Reads bundled Oremus content assets from the app bundle'
  s.author         = 'traditional-catholic-family-apps'
  s.homepage       = 'https://github.com/padge01/traditional-catholic-family-apps'
  s.platforms      = { :ios => '15.1', :tvos => '15.1' }
  s.source         = { :git => '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files   = '**/*.{h,m,mm,swift}'
end
